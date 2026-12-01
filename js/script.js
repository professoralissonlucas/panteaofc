import { readFavoriteIds, toggleFavoriteId } from './favoritos.js';
import { readVoteIds, toggleVoteId } from './interacoes.js';

const playerGrid = document.querySelector('#player-grid');
const playersStatus = document.querySelector('#players-status');
const playerCount = document.querySelector('#player-count');
const localVoteStatus = document.querySelector('#local-vote-status');
const favoritesGrid = document.querySelector('#favorites-grid');
const favoritesStatus = document.querySelector('#favorites-status');
const favoritesCount = document.querySelector('#favorites-count');
const playerOneSelect = document.querySelector('#player-one-select');
const playerTwoSelect = document.querySelector('#player-two-select');
const comparisonStatus = document.querySelector('#comparison-status');
const comparisonResult = document.querySelector('#comparison-result');
const swapPlayersButton = document.querySelector('#swap-players');
const clearComparisonButton = document.querySelector('#clear-comparison');
let playersData = [];
let favoriteIds = [];
let favoriteStorageError = '';
let localVoteIds = [];
let localVoteError = '';

function isValidPlayer(player) {
  return player
    && typeof player.id === 'string'
    && typeof player.nome === 'string'
    && typeof player.nacionalidade === 'string'
    && typeof player.data_nascimento === 'string'
    && !Number.isNaN(Date.parse(`${player.data_nascimento}T00:00:00Z`))
    && typeof player.posicao === 'string'
    && typeof player.clube_atual_ou_ultimo === 'string'
    && Number.isFinite(player.gols)
    && Number.isFinite(player.assistencias)
    && Number.isFinite(player.titulos)
    && Array.isArray(player.premios_individuais)
    && player.premios_individuais.every((award) => typeof award === 'string')
    && typeof player.estatisticas_aproximadas === 'boolean'
    && typeof player.foto === 'string';
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function createPlayerCard(player) {
  const card = document.createElement('article');
  card.className = 'player-card';

  const photo = document.createElement('div');
  photo.className = 'player-photo';

  const initials = document.createElement('span');
  initials.className = 'player-initials';
  initials.setAttribute('aria-hidden', 'true');
  initials.textContent = getInitials(player.nome);
  photo.append(initials);
  photo.append(createFavoriteButton(player));

  const safePhotoPath = player.foto.startsWith('assets/') && !player.foto.includes('..')
    ? player.foto
    : '';

  if (safePhotoPath) {
    const image = document.createElement('img');
    image.src = safePhotoPath;
    image.alt = `Foto de ${player.nome}`;
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    photo.append(image);
  }

  const content = document.createElement('div');
  content.className = 'player-card-content';

  const tags = document.createElement('div');
  tags.className = 'player-tags';
  tags.append(
    createTextElement('span', 'player-nationality', player.nacionalidade),
    createTextElement('span', 'player-position', player.posicao)
  );

  const name = createTextElement('h3', 'player-name', player.nome);
  const birthDate = createTextElement('p', 'player-birthdate', `NASCIMENTO · ${formatBirthDate(player.data_nascimento)}`);
  const club = document.createElement('p');
  club.className = 'player-club';
  club.append(document.createTextNode('CLUBE'), createTextElement('strong', '', player.clube_atual_ou_ultimo));

  const statistics = document.createElement('div');
  statistics.className = 'player-stats';
  statistics.append(
    createStatistic('GOLS', player.gols),
    createStatistic('ASSIST.', player.assistencias),
    createStatistic('TÍTULOS', player.titulos)
  );

  const awards = document.createElement('div');
  awards.className = 'player-awards';
  awards.append(createTextElement('span', 'player-awards-title', 'PRÊMIOS'));
  const awardsList = document.createElement('ul');
  player.premios_individuais.slice(0, 2).forEach((award) => {
    awardsList.append(createTextElement('li', '', award));
  });
  if (player.premios_individuais.length > 2) {
    awardsList.append(createTextElement('li', 'more-awards', `+${player.premios_individuais.length - 2} prêmios`));
  }
  awards.append(awardsList);

  const profileLink = createTextElement('a', 'player-profile-link', 'Ver ficha do jogador ↗');
  profileLink.href = `jogador.html?id=${encodeURIComponent(player.id)}`;

  content.append(tags, name, birthDate, club, statistics, awards, createLocalVoteControl(player), profileLink);
  card.append(photo, content);
  return card;
}

function createFavoriteButton(player, isCompact = false) {
  const isFavorite = favoriteIds.includes(player.id);
  const button = createTextElement('button', `favorite-button${isCompact ? ' comparison-favorite' : ''}${isFavorite ? ' is-favorite' : ''}`, isFavorite ? '♥' : '♡');
  button.type = 'button';
  button.dataset.favoriteId = player.id;
  button.disabled = Boolean(favoriteStorageError);
  button.setAttribute('aria-pressed', String(isFavorite));
  button.setAttribute('aria-label', `${isFavorite ? 'Remover' : 'Adicionar'} ${player.nome} ${isFavorite ? 'dos' : 'aos'} favoritos`);
  button.title = `${isFavorite ? 'Remover dos' : 'Adicionar aos'} favoritos`;
  return button;
}

function createLocalVoteControl(player) {
  const hasVoted = localVoteIds.includes(player.id);
  const control = document.createElement('div');
  control.className = 'local-vote-control';

  const button = createTextElement('button', `local-vote-button${hasVoted ? ' has-voted' : ''}`, hasVoted ? '✓ Votou' : '↑ Votar');
  button.type = 'button';
  button.dataset.voteId = player.id;
  button.disabled = Boolean(localVoteError);
  button.setAttribute('aria-pressed', String(hasVoted));
  button.setAttribute('aria-label', `${hasVoted ? 'Remover voto de' : 'Votar em'} ${player.nome}`);

  const count = createTextElement('span', 'local-vote-count', `${hasVoted ? '1 voto' : '0 votos'} neste navegador`);
  control.append(button, count);
  return control;
}

function createStatistic(label, value) {
  const statistic = document.createElement('div');
  statistic.className = 'player-stat';
  statistic.append(
    createTextElement('span', '', label),
    createTextElement('strong', '', new Intl.NumberFormat('pt-BR').format(value))
  );
  return statistic;
}

function populateComparisonSelects(players) {
  [playerOneSelect, playerTwoSelect].forEach((select) => {
    const placeholder = createTextElement('option', '', 'Selecione um jogador');
    placeholder.value = '';
    select.replaceChildren(placeholder);

    players.forEach((player) => {
      const option = createTextElement('option', '', player.nome);
      option.value = player.id;
      select.append(option);
    });

    select.disabled = players.length === 0;
  });
}

function createComparisonMetric(label, value, otherValue) {
  const metric = document.createElement('div');
  metric.className = 'comparison-metric';

  const higher = value > otherValue;
  metric.append(
    createTextElement('span', 'comparison-metric-label', label),
    createTextElement('strong', higher ? 'comparison-metric-value is-higher' : 'comparison-metric-value', new Intl.NumberFormat('pt-BR').format(value))
  );

  if (higher) {
    metric.append(createTextElement('span', 'higher-label', 'MAIOR NÚMERO'));
  }

  return metric;
}

function createComparisonCard(player, opponent) {
  const card = document.createElement('article');
  card.className = 'comparison-card';

  const heading = document.createElement('header');
  heading.className = 'comparison-card-heading';
  const initials = createTextElement('span', 'comparison-initials', getInitials(player.nome));
  const name = createTextElement('h3', '', player.nome);
  heading.append(initials, name, createFavoriteButton(player, true));

  const details = document.createElement('dl');
  details.className = 'comparison-details';
  [
    ['Nacionalidade', player.nacionalidade],
    ['Posição', player.posicao],
    ['Clube', player.clube_atual_ou_ultimo]
  ].forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'comparison-detail';
    row.append(
      createTextElement('dt', '', label),
      createTextElement('dd', '', value)
    );
    details.append(row);
  });

  const statistics = document.createElement('div');
  statistics.className = 'comparison-statistics';
  statistics.append(
    createComparisonMetric('Gols', player.gols, opponent.gols),
    createComparisonMetric('Assistências', player.assistencias, opponent.assistencias),
    createComparisonMetric('Títulos', player.titulos, opponent.titulos)
  );

  const awards = document.createElement('section');
  awards.className = 'comparison-awards';
  awards.append(createTextElement('h4', '', 'Prêmios individuais'));
  const awardsList = document.createElement('ul');
  player.premios_individuais.forEach((award) => {
    awardsList.append(createTextElement('li', '', award));
  });
  if (player.premios_individuais.length === 0) {
    awardsList.append(createTextElement('li', 'no-awards', 'Nenhum prêmio cadastrado'));
  }
  awards.append(awardsList);

  card.append(heading, details, statistics, awards);
  return card;
}

function renderComparison() {
  const playerOneId = playerOneSelect.value;
  const playerTwoId = playerTwoSelect.value;
  const playerOne = playersData.find((player) => player.id === playerOneId);
  const playerTwo = playersData.find((player) => player.id === playerTwoId);

  comparisonResult.replaceChildren();
  comparisonResult.hidden = true;
  swapPlayersButton.disabled = !playerOne || !playerTwo || playerOne.id === playerTwo.id;
  clearComparisonButton.disabled = !playerOneId && !playerTwoId;

  if (!playerOneId || !playerTwoId) {
    comparisonStatus.hidden = false;
    comparisonStatus.textContent = playerOneId || playerTwoId
      ? 'Selecione um segundo jogador para comparar.'
      : 'Escolha dois jogadores para começar.';
    return;
  }

  if (playerOneId === playerTwoId) {
    comparisonStatus.hidden = false;
    comparisonStatus.textContent = 'Escolha dois jogadores diferentes.';
    return;
  }

  if (!playerOne || !playerTwo) {
    comparisonStatus.hidden = false;
    comparisonStatus.textContent = 'Não foi possível encontrar os jogadores selecionados.';
    return;
  }

  comparisonStatus.hidden = true;
  comparisonResult.hidden = false;
  comparisonResult.append(
    createComparisonCard(playerOne, playerTwo),
    createComparisonCard(playerTwo, playerOne)
  );
}

function formatBirthDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function renderFavorites() {
  favoritesGrid.replaceChildren();

  if (favoriteStorageError) {
    favoritesCount.textContent = 'Armazenamento indisponível';
    favoritesStatus.textContent = favoriteStorageError;
    favoritesStatus.hidden = false;
    return;
  }

  const favorites = playersData.filter((player) => favoriteIds.includes(player.id));
  favoritesCount.textContent = `${favorites.length} ${favorites.length === 1 ? 'favorito salvo' : 'favoritos salvos'}`;

  if (favorites.length === 0) {
    favoritesStatus.textContent = 'Você ainda não tem favoritos. Use o coração nos cartões para adicionar jogadores.';
    favoritesStatus.hidden = false;
    return;
  }

  favoritesGrid.replaceChildren(...favorites.map(createPlayerCard));
  favoritesStatus.hidden = true;
}

function renderPlayerGrid() {
  playerGrid.replaceChildren(...playersData.map(createPlayerCard));
  renderFavorites();
  localVoteStatus.textContent = localVoteError;
  localVoteStatus.hidden = !localVoteError;
}

function handleFavoriteClick(event) {
  const button = event.target.closest('[data-favorite-id]');
  if (!button) return;

  try {
    favoriteIds = toggleFavoriteId(button.dataset.favoriteId);
    favoriteStorageError = '';
  } catch (error) {
    favoriteStorageError = error.message;
    console.error('Não foi possível atualizar os favoritos.', error);
  }

  renderPlayerGrid();
  if (playerOneSelect.value && playerTwoSelect.value) renderComparison();
}

function handleLocalVoteClick(event) {
  const button = event.target.closest('[data-vote-id]');
  if (!button) return;

  try {
    localVoteIds = toggleVoteId(button.dataset.voteId);
    localVoteError = '';
  } catch (error) {
    localVoteError = error.message;
    console.error('Não foi possível registrar o voto.', error);
  }

  renderPlayerGrid();
  if (playerOneSelect.value && playerTwoSelect.value) renderComparison();
}

async function loadPlayers() {
  try {
    const response = await fetch('data/jogadores.json');
    if (!response.ok) {
      throw new Error(`A solicitação do JSON falhou: HTTP ${response.status}`);
    }

    const players = await response.json();
    if (!Array.isArray(players) || !players.every(isValidPlayer)) {
      throw new Error('O arquivo precisa ser uma lista válida de jogadores.');
    }

    playersData = players;
    try {
      favoriteIds = readFavoriteIds();
    } catch (error) {
      favoriteStorageError = error.message;
    }
    try {
      localVoteIds = readVoteIds();
    } catch (error) {
      localVoteError = error.message;
    }

    populateComparisonSelects(playersData);
    playerCount.textContent = `${players.length} ${players.length === 1 ? 'jogador' : 'jogadores'} · estatísticas aproximadas`;

    if (players.length === 0) {
      playersStatus.textContent = 'Nenhum jogador foi cadastrado ainda.';
      comparisonStatus.textContent = 'Não há jogadores cadastrados para comparar.';
      renderFavorites();
      return;
    }

    renderPlayerGrid();
    playersStatus.hidden = true;
  } catch (error) {
    console.error('Não foi possível carregar os jogadores de data/jogadores.json.', error);
    playersStatus.textContent = 'Não foi possível carregar os jogadores. Abra o projeto usando um servidor local e confira o arquivo data/jogadores.json.';
    playerCount.textContent = 'Dados indisponíveis';
    favoritesCount.textContent = 'Dados indisponíveis';
    favoritesStatus.textContent = 'Não foi possível mostrar favoritos sem carregar a base de jogadores.';
    favoritesStatus.hidden = false;
    localVoteStatus.textContent = 'Não foi possível carregar os jogadores para votação.';
    localVoteStatus.hidden = false;
    comparisonStatus.textContent = 'A comparação está indisponível porque a base de jogadores não carregou.';
  }
}

playerOneSelect.addEventListener('change', renderComparison);
playerTwoSelect.addEventListener('change', renderComparison);
swapPlayersButton.addEventListener('click', () => {
  const playerOneId = playerOneSelect.value;
  playerOneSelect.value = playerTwoSelect.value;
  playerTwoSelect.value = playerOneId;
  renderComparison();
});
clearComparisonButton.addEventListener('click', () => {
  playerOneSelect.value = '';
  playerTwoSelect.value = '';
  renderComparison();
});

document.addEventListener('click', handleFavoriteClick);
document.addEventListener('click', handleLocalVoteClick);

loadPlayers();
