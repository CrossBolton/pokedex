const API = 'https://pokeapi.co/api/v2';
const pageSize = 12;
let page = 0;
let total = 0;

const grid = document.querySelector('#pokemon-grid');
const status = document.querySelector('#status');
const form = document.querySelector('#search-form');
const search = document.querySelector('#search');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const pageNumber = document.querySelector('#page-number');
const modal = document.querySelector('#pokemon-modal');
const modalContent = document.querySelector('#modal-content');

const titleCase = value => value.replaceAll('-', ' ').replace(/\b\w/g, char => char.toUpperCase());
const pad = number => String(number).padStart(3, '0');

function cardTemplate(pokemon) {
  const artwork = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
  return `<button class="pokemon-card" type="button" data-name="${pokemon.name}" aria-label="Ver detalhes de ${titleCase(pokemon.name)}">
    <p class="pokemon-number">Nº ${pad(pokemon.id)}</p>
    <img src="${artwork}" alt="" loading="lazy" />
    <p class="pokemon-name">${titleCase(pokemon.name)}</p>
    <div class="types">${pokemon.types.map(({ type }) => `<span class="type type-${type.name}">${titleCase(type.name)}</span>`).join('')}</div>
  </button>`;
}

async function getPokemon(name) {
  const response = await fetch(`${API}/pokemon/${encodeURIComponent(String(name).toLowerCase())}`);
  if (!response.ok) throw new Error('Pokémon não encontrado');
  return response.json();
}

async function showList() {
  status.textContent = 'SINTONIZANDO SINAL...';
  grid.innerHTML = '';
  prev.disabled = page === 0;
  next.disabled = true;
  try {
    const listResponse = await fetch(`${API}/pokemon?limit=${pageSize}&offset=${page * pageSize}`);
    if (!listResponse.ok) throw new Error();
    const list = await listResponse.json();
    total = list.count;
    const pokemon = await Promise.all(list.results.map(({ name }) => getPokemon(name)));
    grid.innerHTML = pokemon.map(cardTemplate).join('');
    pageNumber.textContent = `PÁGINA ${page + 1}`;
    status.textContent = `${total} REGISTROS DISPONÍVEIS`;
    next.disabled = (page + 1) * pageSize >= total;
  } catch {
    status.textContent = 'FALHA NO SINAL. TENTE NOVAMENTE.';
  }
}

async function findPokemon(query) {
  if (!query.trim()) return showList();
  status.textContent = 'PROCURANDO NO ARQUIVO...';
  grid.innerHTML = '';
  try {
    const pokemon = await getPokemon(query.trim());
    grid.innerHTML = cardTemplate(pokemon);
    status.textContent = '1 REGISTRO ENCONTRADO';
    prev.disabled = true;
    next.disabled = true;
    pageNumber.textContent = 'RESULTADO';
  } catch {
    status.textContent = 'REGISTRO NÃO ENCONTRADO. TENTE OUTRO NOME OU NÚMERO.';
  }
}

async function showDetail(name) {
  modalContent.innerHTML = '<div class="detail">CARREGANDO DADOS...</div>';
  modal.showModal();
  try {
    const pokemon = await getPokemon(name);
    const artwork = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
    const cryUrl = pokemon.cries?.latest || pokemon.cries?.legacy;
    modalContent.innerHTML = `<article class="detail">
      <div class="detail-head"><img src="${artwork}" alt="${titleCase(pokemon.name)}" /><div><p class="detail-number">Nº ${pad(pokemon.id)}</p><h2>${titleCase(pokemon.name)}</h2><div class="types">${pokemon.types.map(({ type }) => `<span class="type type-${type.name}">${titleCase(type.name)}</span>`).join('')}</div></div></div>
      <div class="stat-list">${pokemon.stats.map(({ stat, base_stat }) => `<div class="stat"><strong>${titleCase(stat.name)}</strong>${base_stat}</div>`).join('')}<div class="stat"><strong>ALTURA</strong>${pokemon.height / 10} m</div><div class="stat"><strong>PESO</strong>${pokemon.weight / 10} kg</div></div>
      ${cryUrl ? `<button class="cry-button" type="button" data-cry="${cryUrl}">▶ OUVIR GRITO</button>` : '<p class="cry-unavailable">GRITO NÃO DISPONÍVEL NESTE REGISTRO.</p>'}
    </article>`;
  } catch { modalContent.innerHTML = '<div class="detail">ERRO AO CARREGAR DADOS.</div>'; }
}

form.addEventListener('submit', event => { event.preventDefault(); findPokemon(search.value); });
prev.addEventListener('click', () => { page -= 1; showList(); });
next.addEventListener('click', () => { page += 1; showList(); });
grid.addEventListener('click', event => { const card = event.target.closest('.pokemon-card'); if (card) showDetail(card.dataset.name); });
document.querySelector('#close-modal').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modalContent.addEventListener('click', event => {
  const button = event.target.closest('.cry-button');
  if (!button) return;
  const cry = new Audio(button.dataset.cry);
  cry.play().catch(() => {
    button.textContent = 'ÁUDIO INDISPONÍVEL';
  });
});
showList();

const dexView = document.querySelector('#dex-view');
const battleView = document.querySelector('#battle-view');
const battleForm = document.querySelector('#battle-form');
const battleSearch = document.querySelector('#battle-search');
const battleStatus = document.querySelector('#battle-status');
const battleArena = document.querySelector('#battle-arena');
const playerPanel = document.querySelector('#player-panel');
const opponentPanel = document.querySelector('#opponent-panel');
const battleLog = document.querySelector('#battle-log');
const moveList = document.querySelector('#move-list');
let battle = null;

const typeChart = {
  normal: { rock: .5, ghost: 0, steel: .5 }, fire: { grass: 2, ice: 2, bug: 2, steel: 2, fire: .5, water: .5, rock: .5, dragon: .5 },
  water: { fire: 2, ground: 2, rock: 2, water: .5, grass: .5, dragon: .5 }, electric: { water: 2, flying: 2, electric: .5, grass: .5, dragon: .5, ground: 0 },
  grass: { water: 2, ground: 2, rock: 2, fire: .5, grass: .5, poison: .5, flying: .5, bug: .5, dragon: .5, steel: .5 },
  ice: { grass: 2, ground: 2, flying: 2, dragon: 2, fire: .5, water: .5, ice: .5, steel: .5 }, fighting: { normal: 2, ice: 2, rock: 2, dark: 2, steel: 2, poison: .5, flying: .5, psychic: .5, bug: .5, fairy: .5, ghost: 0 },
  poison: { grass: 2, fairy: 2, poison: .5, ground: .5, rock: .5, ghost: .5, steel: 0 }, ground: { fire: 2, electric: 2, poison: 2, rock: 2, steel: 2, grass: .5, bug: .5, flying: 0 },
  flying: { grass: 2, fighting: 2, bug: 2, electric: .5, rock: .5, steel: .5 }, psychic: { fighting: 2, poison: 2, psychic: .5, steel: .5, dark: 0 }, bug: { grass: 2, psychic: 2, dark: 2, fire: .5, fighting: .5, poison: .5, flying: .5, ghost: .5, steel: .5, fairy: .5 },
  rock: { fire: 2, ice: 2, flying: 2, bug: 2, fighting: .5, ground: .5, steel: .5 }, ghost: { psychic: 2, ghost: 2, dark: .5, normal: 0 }, dragon: { dragon: 2, steel: .5, fairy: 0 },
  dark: { psychic: 2, ghost: 2, fighting: .5, dark: .5, fairy: .5 }, steel: { ice: 2, rock: 2, fairy: 2, fire: .5, water: .5, electric: .5, steel: .5 }, fairy: { fighting: 2, dragon: 2, dark: 2, fire: .5, poison: .5, steel: .5 }
};

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const statOf = (pokemon, stat) => pokemon.stats.find(item => item.stat.name === stat)?.base_stat || 50;

async function loadBattleMoves(pokemon) {
  const candidates = pokemon.moves.slice(0, 18).map(item => item.move.name);
  const requests = candidates.map(name => fetch(`${API}/move/${name}`).then(response => response.ok ? response.json() : null).catch(() => null));
  const details = (await Promise.all(requests)).filter(move => move?.power && move.damage_class.name !== 'status');
  const moves = details.slice(0, 4).map(move => ({ name: move.name, power: move.power, accuracy: move.accuracy || 100, type: move.type.name, category: move.damage_class.name }));
  const fallbackType = pokemon.types[0].type.name;
  while (moves.length < 4) moves.push({ name: moves.length ? 'quick-attack' : 'tackle', power: moves.length ? 40 : 45, accuracy: 100, type: moves.length ? 'normal' : fallbackType, category: 'physical' });
  return moves;
}

async function createFighter(pokemon) {
  return { pokemon, moves: await loadBattleMoves(pokemon), maxHp: statOf(pokemon, 'hp') * 2 + 60, hp: statOf(pokemon, 'hp') * 2 + 60, attack: statOf(pokemon, 'attack'), defense: statOf(pokemon, 'defense'), specialAttack: statOf(pokemon, 'special-attack'), specialDefense: statOf(pokemon, 'special-defense'), speed: statOf(pokemon, 'speed') };
}

function fighterTemplate(fighter) {
  const pokemon = fighter.pokemon;
  const artwork = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
  const percent = Math.max(0, fighter.hp / fighter.maxHp * 100);
  const barClass = percent <= 20 ? 'danger' : percent <= 50 ? 'warn' : '';
  return `<div class="fighter-header"><span>${titleCase(pokemon.name)}</span><span>Nº ${pad(pokemon.id)}</span></div>
    <img src="${artwork}" alt="${titleCase(pokemon.name)}" />
    <div class="hp-line"><b>HP</b><div class="hp-bar"><div class="hp-fill ${barClass}" style="width:${percent}%"></div></div><span>${Math.ceil(fighter.hp)}/${fighter.maxHp}</span></div>
    <div class="types">${pokemon.types.map(({ type }) => `<span class="type type-${type.name}">${titleCase(type.name)}</span>`).join('')}</div>`;
}

function renderBattle() {
  if (!battle) return;
  playerPanel.innerHTML = fighterTemplate(battle.player);
  opponentPanel.innerHTML = fighterTemplate(battle.opponent);
  moveList.innerHTML = battle.player.moves.map((move, index) => `<button class="move-button" type="button" data-move="${index}" ${battle.finished || battle.busy ? 'disabled' : ''}>${titleCase(move.name)}<small>${titleCase(move.type)} · PODER ${move.power}</small></button>`).join('');
}

function multiplier(moveType, defender) {
  return defender.pokemon.types.reduce((value, entry) => value * (typeChart[moveType]?.[entry.type.name] ?? 1), 1);
}

async function useMove(attacker, defender, move, attackerName) {
  if (Math.random() * 100 > move.accuracy) { battleLog.textContent = `${attackerName} ERROU O GOLPE!`; await wait(800); return false; }
  const offensive = move.category === 'special' ? attacker.specialAttack : attacker.attack;
  const defensive = move.category === 'special' ? defender.specialDefense : defender.defense;
  const sameType = attacker.pokemon.types.some(entry => entry.type.name === move.type) ? 1.25 : 1;
  const effectiveness = multiplier(move.type, defender);
  const damage = Math.max(1, Math.floor(((move.power * offensive / defensive) / 3 + 8) * sameType * effectiveness * (.85 + Math.random() * .15)));
  defender.hp = Math.max(0, defender.hp - damage);
  battleLog.textContent = `${attackerName} USOU ${titleCase(move.name)}!`;
  renderBattle();
  await wait(700);
  if (effectiveness === 0) battleLog.textContent = 'NÃO TEVE EFEITO...';
  else if (effectiveness >= 2) battleLog.textContent = 'É SUPER EFETIVO!';
  else if (effectiveness < 1) battleLog.textContent = 'NÃO FOI MUITO EFETIVO...';
  else battleLog.textContent = `CAUSOU ${damage} DE DANO!`;
  await wait(900);
  return defender.hp <= 0;
}

async function battleTurn(moveIndex) {
  if (!battle || battle.busy || battle.finished) return;
  battle.busy = true; renderBattle();
  const playerFirst = battle.player.speed >= battle.opponent.speed;
  const cpuMove = battle.opponent.moves[Math.floor(Math.random() * battle.opponent.moves.length)];
  const order = playerFirst ? [[battle.player, battle.opponent, battle.player.moves[moveIndex], 'SEU ' + titleCase(battle.player.pokemon.name)], [battle.opponent, battle.player, cpuMove, 'INIMIGO ' + titleCase(battle.opponent.pokemon.name)]] : [[battle.opponent, battle.player, cpuMove, 'INIMIGO ' + titleCase(battle.opponent.pokemon.name)], [battle.player, battle.opponent, battle.player.moves[moveIndex], 'SEU ' + titleCase(battle.player.pokemon.name)]];
  for (const [attacker, defender, move, name] of order) {
    if (attacker.hp <= 0 || defender.hp <= 0) continue;
    const fainted = await useMove(attacker, defender, move, name);
    if (fainted) { battle.finished = true; battleLog.textContent = defender === battle.opponent ? 'VITÓRIA! O OPONENTE DESMAIOU.' : 'SEU POKÉMON DESMAIOU. FIM DE JOGO.'; break; }
  }
  battle.busy = false; renderBattle();
}

document.querySelectorAll('.mode-tab').forEach(button => button.addEventListener('click', () => {
  const isBattle = button.dataset.view === 'battle';
  dexView.hidden = isBattle; battleView.hidden = !isBattle;
  document.querySelectorAll('.mode-tab').forEach(tab => tab.classList.toggle('active', tab === button));
}));

battleForm.addEventListener('submit', async event => {
  event.preventDefault();
  const query = battleSearch.value.trim();
  if (!query) { battleStatus.textContent = 'INFORME O NOME OU NÚMERO DO SEU POKÉMON.'; return; }
  battleStatus.textContent = 'PREPARANDO A ARENA...'; battleArena.hidden = true;
  try {
    const playerPokemon = await getPokemon(query);
    const opponentPokemon = await getPokemon(Math.floor(Math.random() * 151) + 1);
    const [player, opponent] = await Promise.all([createFighter(playerPokemon), createFighter(opponentPokemon)]);
    battle = { player, opponent, busy: false, finished: false };
    battleStatus.textContent = `${titleCase(playerPokemon.name)} VS ${titleCase(opponentPokemon.name)} — ESCOLHA UM GOLPE!`;
    battleArena.hidden = false; battleLog.textContent = 'A BATALHA VAI COMEÇAR!'; renderBattle();
  } catch { battleStatus.textContent = 'NÃO FOI POSSÍVEL PREPARAR A BATALHA. TENTE OUTRO POKÉMON.'; }
});

moveList.addEventListener('click', event => { const button = event.target.closest('.move-button'); if (button) battleTurn(Number(button.dataset.move)); });
