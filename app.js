(() => {
  "use strict";

  const GRID_SIZE = 12;
  const WORDS_PER_ROUND = 20;
  const PEER_PREFIX = "heartwood-cozy-";
  const DIRECTIONS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],             [0, 1],
    [1, -1],  [1, 0],   [1, 1],
  ];
  const FILL_LETTERS = "EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ";

  const THEMES = {
    farm: {
      name: "Meadow Farm",
      short: "Crops & animals",
      description: "Crops, animals & country life",
      words: [
        "ACORN", "ALFALFA", "APIARY", "APPLE", "BARN", "BARLEY", "BASKET", "BEANS",
        "BEEHIVE", "BLOSSOM", "BOOTS", "CALF", "CARROT", "CHICKEN", "CLOVER", "COMPOST",
        "CORN", "COTTAGE", "COW", "CROP", "DAISY", "DUCKLING", "FARMER", "FENCE",
        "FIELD", "FOAL", "GARDEN", "GOAT", "HARVEST", "HAYSTACK", "HENHOUSE", "HERBS",
        "HONEY", "LANTERN", "MEADOW", "MILK", "ORCHARD", "PLOUGH", "POTATO", "PUMPKIN",
        "RABBIT", "ROOSTER", "SCARECROW", "SEEDLING", "SHEEP", "SHOVEL", "SPROUT",
        "STABLE", "SUNFLOWER", "TRACTOR", "TURNIP", "WATERING", "WHEAT", "WOOL",
      ],
    },
    town: {
      name: "Market Town",
      short: "Shops & crafting",
      description: "Cafes, shops & clever crafts",
      words: [
        "APRON", "BAKERY", "BARGAIN", "BOOKSHOP", "BOUTIQUE", "BREAD", "BUTTON", "CAFE",
        "CANDLE", "CARPENTER", "CASHIER", "CHOCOLATE", "COBBLER", "COUNTER", "CRAFT",
        "CROISSANT", "CUPCAKE", "DISPLAY", "DOUGH", "FABRIC", "FLOUR", "FLORIST",
        "FOUNTAIN", "GLAZE", "GROCER", "JAMJAR", "KETTLE", "MARKET", "MERCHANT",
        "NEEDLE", "OVEN", "PASTRY", "POTION", "RIBBON", "SHELF", "SHOPKEEPER",
        "SIGNBOARD", "SPICES", "STALL", "STORE", "TEAPOT", "THREAD", "TILL", "TOOLBOX",
        "VILLAGE", "WINDOW", "WORKSHOP", "YARN",
      ],
    },
    wilds: {
      name: "Moonlit Wilds",
      short: "Nature & discovery",
      description: "Creatures, fishing & discovery",
      words: [
        "BADGER", "BEETLE", "BERRIES", "BINOCULARS", "BROOK", "BUTTERFLY", "CAMPFIRE",
        "CAVERN", "COMPASS", "CRICKET", "DRAGONFLY", "FERN", "FIREFLY", "FISHING",
        "FOSSIL", "FOXGLOVE", "FROG", "GEODE", "HERON", "HOLLOW", "KINGFISHER",
        "LAGOON", "LAKE", "MAP", "MINNOW", "MOONLIGHT", "MUSHROOM", "NATURE",
        "NEST", "OTTER", "PEBBLE", "PINECONE", "POND", "RANGER", "REEDS", "RIVER",
        "SHELL", "SKETCHBOOK", "STARLIGHT", "STONE", "STREAM", "TADPOLE", "TELESCOPE",
        "TRAIL", "TROUT", "WATERFALL", "WILLOW", "WOODLAND",
      ],
    },
    home: {
      name: "Hearth & Home",
      short: "Decor & daily life",
      description: "Decorating, chores & quiet crafts",
      words: [
        "ARMCHAIR", "BASKET", "BLANKET", "BOOKCASE", "BROOM", "CANDLE", "CARPET",
        "CERAMIC", "CHORE", "CLOCK", "CROCHET", "CUSHION", "DECORATE", "DESK",
        "DRAWER", "DUSTER", "EMBROIDERY", "FIREPLACE", "FRAME", "GARDENING", "HAMPER",
        "HOME", "JOURNAL", "KNITTING", "LAUNDRY", "MENDING", "MOP", "ORGANIZE",
        "PANTRY", "PLANTER", "QUILT", "RECIPE", "SHELF", "SOFA", "STORAGE",
        "SWEEP", "TABLE", "TEACUP", "TIDY", "TOOLKIT", "VASE", "WARDROBE",
        "WASHING", "WINDOW", "WORKROOM", "WREATH",
      ].map((word) => word.toUpperCase()),
    },
  };

  const ICONS = {
    farm: '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M11 42h32M17 42V24l10-8 10 8v18M22 42V31h10v11"/><path d="M12 27h30M7 19c7 0 10-4 10-10 6 1 9 5 9 10"/></svg>',
    town: '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M9 43h36M14 43V22h26v21M11 22h32l-4-9H15l-4 9Z"/><path d="M20 43V32h8v11M33 28h3M18 28h3"/></svg>',
    wilds: '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M8 43h38M16 43l10-29 11 29M21 29h10M13 43l-4-9 7-4M40 43l5-8-7-5"/><path d="M35 13c4 0 7-2 8-6"/></svg>',
    home: '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M9 27 27 12l18 15M14 24v20h26V24M21 44V32h12v12"/><path d="M20 24c4-5 10-5 14 0M24 28h6"/></svg>',
  };

  const state = {
    mode: null,
    roomCode: "",
    localName: "",
    partnerName: "",
    theme: "farm",
    duration: 90,
    peer: null,
    connection: null,
    connected: false,
    gameStatus: "idle",
    puzzle: null,
    foundWords: new Set(),
    foundPaths: [],
    score: 0,
    partnerScore: 0,
    partnerFoundCount: 0,
    partnerFinal: null,
    timerId: null,
    startsAt: 0,
    endsAt: 0,
    clockOffset: 0,
    clockSamples: [],
    activePath: [],
    selecting: false,
    soundEnabled: localStorage.getItem("heartwood-sound") !== "off",
    audioContext: null,
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const elements = {
    views: $$(".view"),
    home: $("#home-view"),
    setup: $("#setup-view"),
    lobby: $("#lobby-view"),
    game: $("#game-view"),
    results: $("#results-view"),
    createForm: $("#create-form"),
    joinForm: $("#join-form"),
    hostName: $("#host-name"),
    guestName: $("#guest-name"),
    roomInput: $("#room-code-input"),
    roomDisplay: $("#room-code-display"),
    startButton: $("#start-game-button"),
    board: $("#word-board"),
    foundList: $("#found-list"),
    timer: $("#timer-display"),
    timerBar: $("#timer-bar"),
    timerWrap: $("#timer-wrap"),
    countdown: $("#countdown-overlay"),
    countdownNumber: $("#countdown-number"),
    howDialog: $("#how-dialog"),
    soundButton: $("#sound-button"),
    toastRegion: $("#toast-region"),
    connectionPill: $("#connection-pill"),
    connectionLabel: $("#connection-label"),
  };

  function showView(view) {
    elements.views.forEach((item) => item.classList.remove("active"));
    view.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setConnectionStatus(status, label) {
    elements.connectionPill.className = `connection-pill ${status}`;
    elements.connectionLabel.textContent = label;
  }

  function toast(message, type = "") {
    const item = document.createElement("div");
    item.className = `toast ${type}`.trim();
    item.textContent = message;
    elements.toastRegion.appendChild(item);
    window.setTimeout(() => {
      item.style.opacity = "0";
      item.style.transform = "translateY(8px)";
      window.setTimeout(() => item.remove(), 250);
    }, 3000);
  }

  function sanitizeName(value) {
    return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 18);
  }

  function generateRoomCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
  }

  function getInitial(name) {
    return (name.trim()[0] || "?").toUpperCase();
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
  }

  function scoreWord(word) {
    return word.length * word.length * 10;
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(items, random) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function makePuzzle(themeKey, seedText) {
    const pool = THEMES[themeKey].words.filter((word) => word.length >= 3 && word.length <= GRID_SIZE);

    for (let attempt = 0; attempt < 300; attempt += 1) {
      const random = seededRandom(hashString(`${themeKey}-${seedText}-${attempt}`));
      const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(""));
      const longWords = shuffle(pool.filter((word) => word.length >= 8), random).slice(0, 4);
      const mediumWords = shuffle(pool.filter((word) => word.length >= 5 && word.length <= 7), random).slice(0, 10);
      const shortWords = shuffle(pool.filter((word) => word.length <= 4), random).slice(0, 6);
      const selectedSet = new Set([...longWords, ...mediumWords, ...shortWords]);

      if (selectedSet.size < WORDS_PER_ROUND) {
        for (const word of shuffle(pool, random)) {
          selectedSet.add(word);
          if (selectedSet.size === WORDS_PER_ROUND) break;
        }
      }

      const candidates = [...selectedSet]
        .slice(0, WORDS_PER_ROUND)
        .sort((a, b) => b.length - a.length);
      const placements = {};
      let failed = false;

      for (const word of candidates) {
        const options = [];

        for (const [rowStep, colStep] of shuffle(DIRECTIONS, random)) {
          for (let row = 0; row < GRID_SIZE; row += 1) {
            for (let col = 0; col < GRID_SIZE; col += 1) {
              const endRow = row + rowStep * (word.length - 1);
              const endCol = col + colStep * (word.length - 1);
              if (endRow < 0 || endRow >= GRID_SIZE || endCol < 0 || endCol >= GRID_SIZE) continue;

              let valid = true;
              let overlap = 0;
              for (let letterIndex = 0; letterIndex < word.length; letterIndex += 1) {
                const gridLetter = grid[row + rowStep * letterIndex][col + colStep * letterIndex];
                if (gridLetter && gridLetter !== word[letterIndex]) {
                  valid = false;
                  break;
                }
                if (gridLetter === word[letterIndex]) overlap += 1;
              }
              if (valid) {
                const centerDistance = Math.abs(endRow + row - (GRID_SIZE - 1))
                  + Math.abs(endCol + col - (GRID_SIZE - 1));
                options.push({
                  row,
                  col,
                  rowStep,
                  colStep,
                  score: overlap * 12 - centerDistance * 0.08 + random(),
                });
              }
            }
          }
        }

        if (!options.length) {
          failed = true;
          break;
        }

        options.sort((a, b) => b.score - a.score);
        const choice = options[Math.floor(random() * Math.min(5, options.length))];
        const path = [];
        for (let letterIndex = 0; letterIndex < word.length; letterIndex += 1) {
          const row = choice.row + choice.rowStep * letterIndex;
          const col = choice.col + choice.colStep * letterIndex;
          grid[row][col] = word[letterIndex];
          path.push(row * GRID_SIZE + col);
        }
        placements[word] = path;
      }

      if (failed) continue;

      for (let row = 0; row < GRID_SIZE; row += 1) {
        for (let col = 0; col < GRID_SIZE; col += 1) {
          if (!grid[row][col]) {
            grid[row][col] = FILL_LETTERS[Math.floor(random() * FILL_LETTERS.length)];
          }
        }
      }

      return {
        seed: seedText,
        theme: themeKey,
        grid: grid.flat(),
        words: candidates,
        placements,
      };
    }

    throw new Error("Unable to build a complete puzzle.");
  }

  function setupMode(mode) {
    state.mode = mode;
    const isHost = mode === "host";
    elements.createForm.classList.toggle("hidden", !isHost);
    elements.joinForm.classList.toggle("hidden", isHost);
    $("#setup-eyebrow").textContent = isHost ? "Set the table" : "Follow the lantern";
    $("#setup-title").textContent = isHost ? "Create your game" : "Join your person";
    $("#setup-description").textContent = isHost
      ? "Pick a cozy corner of the world for tonight's puzzle."
      : "Enter the room code they sent you and we'll bring you together.";
    showView(elements.setup);
    window.setTimeout(() => (isHost ? elements.hostName : elements.guestName).focus(), 150);
  }

  function updateOptionStyles() {
    $$(".theme-option").forEach((option) => {
      option.classList.toggle("selected", option.querySelector("input").checked);
    });
    $$(".duration-options label").forEach((option) => {
      option.classList.toggle("selected", option.querySelector("input").checked);
    });
  }

  function updateLobby() {
    const isHost = state.mode === "host";
    const theme = THEMES[state.theme];
    $("#lobby-kicker").textContent = isHost ? "Your room is ready" : "You found the room";
    $("#lobby-title").textContent = isHost ? "Meet at the garden gate" : "Almost time to begin";
    $("#lobby-subtitle").textContent = isHost
      ? "Send this code to your partner. We'll keep the gate open."
      : "You're both here. The host will start the round.";
    elements.roomDisplay.textContent = state.roomCode;
    $("#local-lobby-name").textContent = state.localName;
    $("#local-role").textContent = isHost ? "Host" : "Guest";
    $("#local-avatar").textContent = getInitial(state.localName);
    $("#lobby-theme-icon").innerHTML = ICONS[state.theme];
    $("#lobby-theme-name").textContent = theme.name;
    $("#lobby-theme-description").textContent = theme.description;
    $("#lobby-duration").textContent = formatTime(state.duration);

    const partnerRow = $("#partner-row");
    const partnerStatus = $(".waiting-dots");
    if (state.partnerName) {
      partnerRow.classList.remove("waiting");
      $("#partner-lobby-name").textContent = state.partnerName;
      $("#partner-role").textContent = isHost ? "Guest" : "Host";
      $("#partner-avatar").textContent = getInitial(state.partnerName);
      partnerStatus.innerHTML = '<span class="ready-tag">Ready</span>';
    } else {
      partnerRow.classList.add("waiting");
      $("#partner-lobby-name").textContent = isHost ? "Waiting for your person..." : "Connecting...";
      $("#partner-role").textContent = isHost ? "Share the room code" : "Finding the host";
      $("#partner-avatar").textContent = "?";
      partnerStatus.innerHTML = "<i></i><i></i><i></i>";
    }

    if (isHost) {
      elements.startButton.disabled = !state.connected;
      elements.startButton.textContent = state.connected ? "Start the round" : "Waiting for your partner";
      $("#lobby-action-hint").textContent = state.connected
        ? "You're both here. Start whenever you're ready."
        : "The round can begin when both players are here.";
    } else {
      elements.startButton.disabled = true;
      elements.startButton.textContent = "Waiting for the host";
      $("#lobby-action-hint").textContent = "The host will begin the round for both of you.";
    }
  }

  function peerAvailable() {
    if (typeof window.Peer !== "function") {
      toast("The online service did not load. Check your internet connection and try again.", "error");
      setConnectionStatus("error", "Online service unavailable");
      return false;
    }
    return true;
  }

  function attachConnection(connection) {
    state.connection = connection;

    connection.on("open", () => {
      state.connected = true;
      setConnectionStatus("connected", "Partner connected");
      if (state.mode === "guest") {
        send({ type: "JOIN", name: state.localName });
        [0, 250, 500].forEach((delay) => {
          window.setTimeout(() => send({ type: "CLOCK_PING", sentAt: Date.now() }), delay);
        });
      }
      updateLobby();
    });

    connection.on("data", handleMessage);

    connection.on("close", () => {
      state.connected = false;
      setConnectionStatus("error", "Partner disconnected");
      if (state.gameStatus === "playing") {
        toast("Your partner disconnected. Your round will keep going.", "error");
      } else {
        toast("Your partner left the room.", "error");
      }
      updateLobby();
      renderResults();
    });

    connection.on("error", () => {
      setConnectionStatus("error", "Connection interrupted");
      toast("The connection was interrupted. Please try the room again.", "error");
    });
  }

  function createRoom() {
    if (!peerAvailable()) return;
    state.roomCode = generateRoomCode();
    setConnectionStatus("connecting", "Opening room...");
    updateLobby();
    showView(elements.lobby);

    state.peer = new window.Peer(`${PEER_PREFIX}${state.roomCode.toLowerCase()}`, { debug: 1 });
    state.peer.on("open", () => {
      setConnectionStatus("connecting", "Waiting for partner");
      updateLobby();
    });
    state.peer.on("connection", (connection) => {
      if (state.connection && state.connection.open) {
        connection.on("open", () => connection.send({ type: "ROOM_FULL" }));
        window.setTimeout(() => connection.close(), 500);
        return;
      }
      attachConnection(connection);
    });
    state.peer.on("error", (error) => {
      setConnectionStatus("error", "Could not open room");
      const message = error.type === "unavailable-id"
        ? "That room code was already in use. Please create a new room."
        : "We couldn't open the room. Check your connection and try again.";
      toast(message, "error");
    });
  }

  function joinRoom() {
    if (!peerAvailable()) return;
    setConnectionStatus("connecting", "Finding room...");
    updateLobby();
    showView(elements.lobby);

    state.peer = new window.Peer(undefined, { debug: 1 });
    state.peer.on("open", () => {
      const connection = state.peer.connect(`${PEER_PREFIX}${state.roomCode.toLowerCase()}`, {
        reliable: true,
        serialization: "json",
      });
      attachConnection(connection);
      window.setTimeout(() => {
        if (!state.connected && state.gameStatus === "idle") {
          setConnectionStatus("error", "Room not found");
          toast("We couldn't find that room. Check the code and try again.", "error");
        }
      }, 9000);
    });
    state.peer.on("error", (error) => {
      setConnectionStatus("error", "Room not found");
      const message = error.type === "peer-unavailable"
        ? "That room isn't open yet. Check the code or ask the host to create it again."
        : "We couldn't join the room. Check your connection and try again.";
      toast(message, "error");
    });
  }

  function send(message) {
    if (state.connection?.open) {
      state.connection.send(message);
    }
  }

  function handleMessage(message) {
    if (!message || typeof message !== "object" || typeof message.type !== "string") return;

    switch (message.type) {
      case "JOIN": {
        if (state.mode !== "host") return;
        state.partnerName = sanitizeName(String(message.name || "Partner")) || "Partner";
        send({
          type: "ROOM_STATE",
          hostName: state.localName,
          theme: state.theme,
          duration: state.duration,
          roomCode: state.roomCode,
        });
        updateLobby();
        toast(`${state.partnerName} joined the room.`, "success");
        playTone("join");
        break;
      }
      case "ROOM_STATE": {
        if (state.mode !== "guest") return;
        state.partnerName = sanitizeName(String(message.hostName || "Partner")) || "Partner";
        state.theme = THEMES[message.theme] ? message.theme : "farm";
        state.duration = [60, 90, 120].includes(Number(message.duration)) ? Number(message.duration) : 90;
        updateLobby();
        toast(`You're in ${state.partnerName}'s room.`, "success");
        playTone("join");
        break;
      }
      case "START": {
        if (state.mode !== "guest" || !message.puzzle) return;
        startRound({
          puzzle: message.puzzle,
          startsAt: Number(message.startsAt) - state.clockOffset,
          endsAt: Number(message.endsAt) - state.clockOffset,
        });
        break;
      }
      case "CLOCK_PING": {
        if (state.mode === "host") {
          send({
            type: "CLOCK_PONG",
            guestSentAt: Number(message.sentAt),
            hostTime: Date.now(),
          });
        }
        break;
      }
      case "CLOCK_PONG": {
        if (state.mode !== "guest") return;
        const receivedAt = Date.now();
        const guestSentAt = Number(message.guestSentAt);
        const hostTime = Number(message.hostTime);
        if (!Number.isFinite(guestSentAt) || !Number.isFinite(hostTime)) return;
        state.clockSamples.push({
          rtt: receivedAt - guestSentAt,
          offset: hostTime - (guestSentAt + receivedAt) / 2,
        });
        state.clockSamples.sort((a, b) => a.rtt - b.rtt);
        state.clockOffset = state.clockSamples[0].offset;
        break;
      }
      case "PLAYER_UPDATE": {
        state.partnerScore = Math.max(0, Number(message.score) || 0);
        state.partnerFoundCount = Math.max(0, Number(message.foundCount) || 0);
        updateScorePanel();
        break;
      }
      case "FINISH": {
        state.partnerFinal = {
          score: Math.max(0, Number(message.score) || 0),
          foundCount: Math.max(0, Number(message.foundCount) || 0),
        };
        state.partnerScore = state.partnerFinal.score;
        state.partnerFoundCount = state.partnerFinal.foundCount;
        if (state.gameStatus === "finished") renderResults();
        break;
      }
      case "ROOM_FULL": {
        toast("That room already has two players.", "error");
        leaveRoom();
        setupMode("guest");
        break;
      }
      default:
        break;
    }
  }

  function hostStartRound() {
    if (state.mode !== "host" || !state.connected) return;
    const seed = `${state.roomCode}-${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
    let puzzle;
    try {
      puzzle = makePuzzle(state.theme, seed);
    } catch {
      toast("This board would not settle. Please start the round once more.", "error");
      return;
    }
    const startsAt = Date.now() + 3200;
    const endsAt = startsAt + state.duration * 1000;
    send({ type: "START", puzzle, startsAt, endsAt });
    startRound({ puzzle, startsAt, endsAt });
  }

  function resetRoundState() {
    state.foundWords = new Set();
    state.foundPaths = [];
    state.score = 0;
    state.partnerScore = 0;
    state.partnerFoundCount = 0;
    state.partnerFinal = null;
    state.activePath = [];
    state.selecting = false;
    clearInterval(state.timerId);
    state.timerId = null;
  }

  function startRound({ puzzle, startsAt, endsAt }) {
    if (!puzzle?.grid || !Array.isArray(puzzle.grid) || puzzle.grid.length !== GRID_SIZE * GRID_SIZE) {
      toast("The puzzle data was incomplete. Please start another round.", "error");
      return;
    }
    resetRoundState();
    state.puzzle = puzzle;
    state.theme = THEMES[puzzle.theme] ? puzzle.theme : state.theme;
    state.startsAt = startsAt;
    state.endsAt = endsAt;
    state.gameStatus = "countdown";
    renderBoard();
    prepareGameUI();
    showView(elements.game);
    elements.countdown.classList.remove("hidden");
    runClock();
    state.timerId = window.setInterval(runClock, 100);
  }

  function prepareGameUI() {
    const total = state.puzzle.words.length;
    $("#game-theme-kicker").textContent = THEMES[state.theme].name;
    $("#game-local-name").textContent = state.localName;
    $("#game-partner-name").textContent = state.partnerName || "Partner";
    $("#game-local-avatar").textContent = getInitial(state.localName);
    $("#game-partner-avatar").textContent = getInitial(state.partnerName || "Partner");
    $("#local-found-count").textContent = `0 / ${total}`;
    $("#partner-found-count").textContent = `0 / ${total}`;
    $("#basket-count").textContent = `0 / ${total}`;
    $("#local-score").textContent = "0";
    $("#partner-score").textContent = "0";
    renderTargetWords();
    elements.timerWrap.classList.remove("urgent");
  }

  function renderTargetWords() {
    elements.foundList.innerHTML = "";
    [...state.puzzle.words].sort((a, b) => a.localeCompare(b)).forEach((word) => {
      const points = scoreWord(word);
      const item = document.createElement("div");
      item.className = "target-word";
      item.dataset.word = word;
      item.setAttribute("aria-label", `${toTitleCase(word)}, worth ${points} points`);

      const check = document.createElement("span");
      check.className = "target-check";
      check.setAttribute("aria-hidden", "true");

      const label = document.createElement("strong");
      label.textContent = toTitleCase(word);

      const score = document.createElement("span");
      score.className = "target-points";
      score.textContent = `${points} pts`;

      item.append(check, label, score);
      elements.foundList.appendChild(item);
    });
  }

  function renderBoard() {
    elements.board.innerHTML = "";
    state.puzzle.grid.forEach((letter, index) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "letter-cell";
      cell.dataset.index = String(index);
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", `Letter ${letter}, row ${Math.floor(index / GRID_SIZE) + 1}, column ${(index % GRID_SIZE) + 1}`);
      cell.textContent = letter;
      elements.board.appendChild(cell);
    });
  }

  function runClock() {
    const now = Date.now();
    if (now < state.startsAt) {
      const seconds = Math.max(1, Math.ceil((state.startsAt - now) / 1000));
      elements.countdownNumber.textContent = String(seconds);
      elements.timer.textContent = formatTime(state.duration);
      return;
    }

    if (state.gameStatus === "countdown") {
      state.gameStatus = "playing";
      elements.countdown.classList.add("hidden");
      playTone("start");
    }

    const remainingMs = Math.max(0, state.endsAt - now);
    const remainingSeconds = remainingMs / 1000;
    elements.timer.textContent = formatTime(remainingSeconds);
    elements.timerBar.style.transform = `scaleX(${Math.max(0, Math.min(1, remainingMs / (state.duration * 1000)))})`;
    elements.timerWrap.classList.toggle("urgent", remainingSeconds <= 10);

    if (remainingMs <= 0) finishRound();
  }

  function getStraightPath(startIndex, endIndex) {
    const startRow = Math.floor(startIndex / GRID_SIZE);
    const startCol = startIndex % GRID_SIZE;
    const endRow = Math.floor(endIndex / GRID_SIZE);
    const endCol = endIndex % GRID_SIZE;
    const rowDistance = endRow - startRow;
    const colDistance = endCol - startCol;

    if (rowDistance !== 0 && colDistance !== 0 && Math.abs(rowDistance) !== Math.abs(colDistance)) {
      return [];
    }
    const steps = Math.max(Math.abs(rowDistance), Math.abs(colDistance));
    if (steps === 0) return [startIndex];
    const rowStep = Math.sign(rowDistance);
    const colStep = Math.sign(colDistance);
    const path = [];
    for (let step = 0; step <= steps; step += 1) {
      path.push((startRow + rowStep * step) * GRID_SIZE + startCol + colStep * step);
    }
    return path;
  }

  function renderActivePath() {
    $$(".letter-cell.selecting").forEach((cell) => cell.classList.remove("selecting"));
    state.activePath.forEach((index) => {
      elements.board.children[index]?.classList.add("selecting");
    });
  }

  function beginSelection(index, pointerId) {
    if (state.gameStatus !== "playing") return;
    state.selecting = true;
    state.activePath = [index];
    elements.board.setPointerCapture?.(pointerId);
    renderActivePath();
  }

  function moveSelection(index) {
    if (!state.selecting || state.gameStatus !== "playing") return;
    const path = getStraightPath(state.activePath[0], index);
    if (path.length) {
      state.activePath = path;
      renderActivePath();
    }
  }

  function endSelection() {
    if (!state.selecting) return;
    state.selecting = false;
    const path = [...state.activePath];
    state.activePath = [];
    $$(".letter-cell.selecting").forEach((cell) => cell.classList.remove("selecting"));
    if (state.gameStatus !== "playing" || path.length < 3) return;

    const selected = path.map((index) => state.puzzle.grid[index]).join("");
    const reversed = [...selected].reverse().join("");
    const match = state.puzzle.words.includes(selected)
      ? selected
      : state.puzzle.words.includes(reversed)
        ? reversed
        : null;

    if (!match) {
      path.forEach((index) => {
        const cell = elements.board.children[index];
        cell?.classList.add("miss");
        window.setTimeout(() => cell?.classList.remove("miss"), 300);
      });
      playTone("miss");
      return;
    }

    if (state.foundWords.has(match)) {
      toast(`${toTitleCase(match)} is already in your basket.`);
      return;
    }

    registerWord(match, path);
  }

  function registerWord(word, path) {
    const points = scoreWord(word);
    state.foundWords.add(word);
    state.foundPaths.push(path);
    state.score += points;
    path.forEach((index) => elements.board.children[index]?.classList.add("found"));
    addFoundWord(word, points);
    updateScorePanel();
    send({
      type: "PLAYER_UPDATE",
      score: state.score,
      foundCount: state.foundWords.size,
    });
    playTone("word");
  }

  function toTitleCase(word) {
    return word.charAt(0) + word.slice(1).toLowerCase();
  }

  function addFoundWord(word, points) {
    const item = elements.foundList.querySelector(`[data-word="${word}"]`);
    item?.classList.add("found");
    item?.setAttribute("aria-label", `${toTitleCase(word)} found, ${points} points earned`);
    const pointsLabel = item?.querySelector(".target-points");
    if (pointsLabel) pointsLabel.textContent = `+${points}`;
    $("#basket-count").textContent = `${state.foundWords.size} / ${state.puzzle.words.length}`;
  }

  function updateScorePanel() {
    const total = state.puzzle?.words?.length || WORDS_PER_ROUND;
    $("#local-score").textContent = state.score.toLocaleString();
    $("#partner-score").textContent = state.partnerScore.toLocaleString();
    $("#local-found-count").textContent = `${state.foundWords.size} / ${total}`;
    $("#partner-found-count").textContent = `${state.partnerFoundCount} / ${total}`;
  }

  function finishRound() {
    if (state.gameStatus === "finished") return;
    clearInterval(state.timerId);
    state.timerId = null;
    state.gameStatus = "finished";
    state.selecting = false;
    state.activePath = [];
    renderActivePath();
    elements.timer.textContent = "0:00";
    elements.timerBar.style.transform = "scaleX(0)";
    send({
      type: "FINISH",
      score: state.score,
      foundCount: state.foundWords.size,
    });
    playTone("finish");
    renderResults();
    showView(elements.results);
  }

  function renderResults() {
    if (state.gameStatus !== "finished") return;
    const partnerScore = state.partnerFinal?.score ?? state.partnerScore;
    const partnerWords = state.partnerFinal?.foundCount ?? state.partnerFoundCount;
    const localWins = state.score > partnerScore;
    const partnerWins = partnerScore > state.score;
    const tie = state.score === partnerScore;

    $("#result-local-name").textContent = state.localName;
    $("#result-partner-name").textContent = state.partnerName || "Partner";
    $("#result-local-avatar").textContent = getInitial(state.localName);
    $("#result-partner-avatar").textContent = getInitial(state.partnerName || "Partner");
    $("#result-local-score").textContent = state.score.toLocaleString();
    $("#result-partner-score").textContent = partnerScore.toLocaleString();
    $("#result-local-words").textContent = `${state.foundWords.size} word${state.foundWords.size === 1 ? "" : "s"}`;
    $("#result-partner-words").textContent = `${partnerWords} word${partnerWords === 1 ? "" : "s"}`;
    $("#together-total").textContent = String(state.foundWords.size + partnerWords);
    $("#local-result-card").classList.toggle("winner", localWins);
    $("#partner-result-card").classList.toggle("winner", partnerWins);
    $("#results-title").textContent = tie
      ? "A perfectly even harvest"
      : localWins
        ? "Your basket overflowed"
        : `${state.partnerName || "Your person"} found the golden word`;
    $("#results-message").textContent = tie
      ? "You were in step all the way."
      : localWins
        ? "A beautiful win, gathered one word at a time."
        : "Close company and a good game. That's a lovely evening.";

    const isHost = state.mode === "host";
    $("#rematch-button").classList.toggle("hidden", !isHost);
    $("#results-hint").textContent = !state.connected
      ? "Your partner is offline, but your result is safe here."
      : isHost
        ? "A rematch uses the same world with a brand-new board."
        : "Waiting for the host to begin another round.";
  }

  function playTone(kind) {
    if (!state.soundEnabled) return;
    try {
      state.audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const context = state.audioContext;
      if (context.state === "suspended") context.resume();
      const now = context.currentTime;
      const notes = {
        join: [392, 523],
        start: [330, 440, 554],
        word: [523, 659],
        miss: [160],
        finish: [523, 440, 349],
      }[kind] || [440];

      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = kind === "miss" ? "triangle" : "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, now + index * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.09, now + index * 0.09 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.09 + 0.15);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(now + index * 0.09);
        oscillator.stop(now + index * 0.09 + 0.17);
      });
    } catch {
      state.soundEnabled = false;
    }
  }

  function copyInvite() {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("join", state.roomCode);
    const text = `${state.localName} invited you to a Heartwood word search.\nRoom: ${state.roomCode}\n${url}`;

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => toast("Invite link copied.", "success"))
        .catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    toast(copied ? "Invite link copied." : `Room code: ${state.roomCode}`, copied ? "success" : "");
  }

  function leaveRoom() {
    clearInterval(state.timerId);
    state.timerId = null;
    state.connection?.close();
    state.peer?.destroy();
    state.peer = null;
    state.connection = null;
    state.connected = false;
    state.partnerName = "";
    state.gameStatus = "idle";
    state.puzzle = null;
    state.clockOffset = 0;
    state.clockSamples = [];
    setConnectionStatus("", "Ready to play");
  }

  function goHome() {
    leaveRoom();
    history.replaceState({}, "", window.location.pathname);
    showView(elements.home);
  }

  function confirmLeaveGame() {
    if (state.gameStatus === "playing" || state.gameStatus === "countdown") {
      if (!window.confirm("Leave this round? Your current score will be lost.")) return;
    }
    goHome();
  }

  function bindEvents() {
    $("#open-create-button").addEventListener("click", () => setupMode("host"));
    $("#open-join-button").addEventListener("click", () => setupMode("guest"));
    $("#setup-back-button").addEventListener("click", () => showView(elements.home));
    $("#brand-button").addEventListener("click", confirmLeaveGame);
    $("#leave-room-button").addEventListener("click", goHome);
    $("#game-leave-button").addEventListener("click", confirmLeaveGame);
    $("#results-home-button").addEventListener("click", goHome);
    $("#room-code-button").addEventListener("click", copyInvite);
    elements.startButton.addEventListener("click", hostStartRound);
    $("#rematch-button").addEventListener("click", hostStartRound);

    elements.createForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = sanitizeName(elements.hostName.value);
      if (!name) {
        toast("Add your name before opening the room.", "error");
        elements.hostName.focus();
        return;
      }
      state.localName = name;
      state.theme = new FormData(elements.createForm).get("theme") || "farm";
      state.duration = Number(new FormData(elements.createForm).get("duration")) || 90;
      createRoom();
    });

    elements.joinForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = sanitizeName(elements.guestName.value);
      const code = elements.roomInput.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
      if (!name) {
        toast("Add your name before joining.", "error");
        elements.guestName.focus();
        return;
      }
      if (code.length !== 6) {
        toast("Room codes have six letters.", "error");
        elements.roomInput.focus();
        return;
      }
      state.localName = name;
      state.roomCode = code;
      joinRoom();
    });

    elements.roomInput.addEventListener("input", () => {
      elements.roomInput.value = elements.roomInput.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
    });

    $$('input[name="theme"], input[name="duration"]').forEach((input) => {
      input.addEventListener("change", updateOptionStyles);
    });

    elements.board.addEventListener("pointerdown", (event) => {
      const cell = event.target.closest(".letter-cell");
      if (!cell) return;
      event.preventDefault();
      beginSelection(Number(cell.dataset.index), event.pointerId);
    });

    elements.board.addEventListener("pointermove", (event) => {
      if (!state.selecting) return;
      event.preventDefault();
      const hovered = document.elementFromPoint(event.clientX, event.clientY)?.closest(".letter-cell");
      if (hovered && elements.board.contains(hovered)) moveSelection(Number(hovered.dataset.index));
    });

    elements.board.addEventListener("pointerup", endSelection);
    elements.board.addEventListener("pointercancel", endSelection);
    window.addEventListener("pointerup", endSelection);

    $("#how-button").addEventListener("click", () => elements.howDialog.showModal());
    $("#close-how-button").addEventListener("click", () => elements.howDialog.close());
    $("#got-it-button").addEventListener("click", () => elements.howDialog.close());
    elements.howDialog.addEventListener("click", (event) => {
      if (event.target === elements.howDialog) elements.howDialog.close();
    });

    elements.soundButton.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      localStorage.setItem("heartwood-sound", state.soundEnabled ? "on" : "off");
      elements.soundButton.classList.toggle("muted", !state.soundEnabled);
      elements.soundButton.setAttribute("aria-label", state.soundEnabled ? "Mute sound" : "Turn sound on");
      if (state.soundEnabled) playTone("word");
    });

    window.addEventListener("beforeunload", () => {
      state.connection?.close();
      state.peer?.destroy();
    });
  }

  function init() {
    bindEvents();
    updateOptionStyles();
    elements.soundButton.classList.toggle("muted", !state.soundEnabled);
    elements.soundButton.setAttribute("aria-label", state.soundEnabled ? "Mute sound" : "Turn sound on");

    const joinCode = new URLSearchParams(window.location.search)
      .get("join")
      ?.toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 6);
    if (joinCode?.length === 6) {
      elements.roomInput.value = joinCode;
      setupMode("guest");
    }
  }

  init();
})();
