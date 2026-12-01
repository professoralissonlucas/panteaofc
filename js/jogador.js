import { readFavoriteIds, toggleFavoriteId } from './favoritos.js';
import { addComment, deleteComment, readComments, readVoteIds, toggleVoteId } from './interacoes.js';

const profileStatus = document.querySelector('#profile-status');
const profileContainer = document.querySelector('#individual-profile');
const discussionSection = document.querySelector('#discussao');
const discussionPlayerName = document.querySelector('#discussion-player-name');
const commentForm = document.querySelector('#comment-form');
const commentInput = document.querySelector('#comment-input');
const commentSubmit = document.querySelector('#comment-submit');
const commentStatus = document.querySelector('#comment-status');
const commentsList = document.querySelector('#comments-list');
const commentsEmpty = document.querySelector('#comments-empty');
let currentPlayer;
let favoriteIds = [];
let favoriteStorageError = '';
let voteIds = [];
let voteStorageError = '';

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function getInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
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

function updateFavoriteButton(button) {
  const isFavorite = favoriteIds.includes(currentPlayer.id);
  button.classList.toggle('is-favorite', isFavorite);
  button.textContent = isFavorite ? '♥ Remover dos favoritos' : '♡ Adicionar aos favoritos';
  button.setAttribute('aria-pressed', String(isFavorite));
  button.setAttribute('aria-label', `${isFavorite ? 'Remover' : 'Adicionar'} ${currentPlayer.nome} ${isFavorite ? 'dos' : 'aos'} favoritos`);
  button.disabled = Boolean(favoriteStorageError);
}

function updateVoteControl(button, count) {
  const hasVoted = voteIds.includes(currentPlayer.id);
  button.classList.toggle('has-voted', hasVoted);
  button.textContent = hasVoted ? '✓ Desfazer meu voto' : '↑ Votar neste jogador';
  button.setAttribute('aria-pressed', String(hasVoted));
  button.setAttribute('aria-label', `${hasVoted ? 'Remover meu voto de' : 'Votar em'} ${currentPlayer.nome}`);
  button.disabled = Boolean(voteStorageError);
  count.textContent = `${hasVoted ? '1 voto' : '0 votos'} registrado${hasVoted ? '' : 's'} neste navegador`;
}

function displayDate(date) {
  return new Date(date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function renderComments() {
  let comments;
  try {
    comments = readComments(currentPlayer.id);
  } catch (error) {
    console.error('Não foi possível carregar os comentários locais.', error);
    commentsList.replaceChildren();
    commentsEmpty.textContent = error.message;
    commentsEmpty.hidden = false;
    commentInput.disabled = true;
    commentSubmit.disabled = true;
    return;
  }

  commentInput.disabled = false;
  commentSubmit.disabled = false;
  commentsList.replaceChildren();
  commentsEmpty.textContent = comments.length === 0
    ? 'Ainda não há comentários sobre este jogador neste navegador.'
    : '';
  commentsEmpty.hidden = comments.length > 0;

  comments.forEach((comment) => {
    const card = document.createElement('article');
    card.className = 'comment-card';

    const heading = document.createElement('div');
    heading.className = 'comment-heading';
    heading.append(
      createTextElement('span', 'comment-author', 'Visitante local'),
      createTextElement('time', 'comment-date', displayDate(comment.createdAt))
    );
    heading.lastElementChild.dateTime = comment.createdAt;

    const text = createTextElement('p', 'comment-text', comment.text);
    const removeButton = createTextElement('button', 'comment-delete', 'Excluir');
    removeButton.type = 'button';
    removeButton.dataset.deleteComment = comment.id;
    removeButton.setAttribute('aria-label', 'Excluir este comentário');

    card.append(heading, text, removeButton);
    commentsList.append(card);
  });
}

function renderProfile(player) {
  currentPlayer = player;
  const layout = document.createElement('div');
  layout.className = 'individual-profile-layout';

  const portrait = document.createElement('div');
  portrait.className = 'individual-profile-photo player-photo';
  portrait.append(createTextElement('span', 'player-initials', getInitials(player.nome)));
  const safePhotoPath = player.foto.startsWith('assets/') && !player.foto.includes('..')
    ? player.foto
    : '';
  if (safePhotoPath) {
    const image = document.createElement('img');
    image.src = safePhotoPath;
    image.alt = `Foto de ${player.nome}`;
    image.addEventListener('error', () => image.remove(), { once: true });
    portrait.append(image);
  }

  const content = document.createElement('div');
  content.className = 'individual-profile-content';
  content.append(
    createTextElement('p', 'section-kicker', 'FICHA DO JOGADOR'),
    createTextElement('h1', '', player.nome)
  );

  const favoriteButton = createTextElement('button', 'favorite-button favorite-profile-button', '');
  favoriteButton.type = 'button';
  favoriteButton.setAttribute('aria-label', `Adicionar ${player.nome} aos favoritos`);
  favoriteButton.addEventListener('click', () => {
    try {
      favoriteIds = toggleFavoriteId(player.id);
      favoriteStorageError = '';
      favoriteStatus.textContent = '';
      favoriteStatus.hidden = true;
    } catch (error) {
      favoriteStorageError = error.message;
      favoriteStatus.textContent = favoriteStorageError;
      favoriteStatus.hidden = false;
      console.error('Não foi possível atualizar os favoritos.', error);
    }
    updateFavoriteButton(favoriteButton);
  });
  updateFavoriteButton(favoriteButton);

  const favoriteStatus = createTextElement('p', 'profile-favorite-status', '');
  favoriteStatus.hidden = !favoriteStorageError;
  if (favoriteStorageError) favoriteStatus.textContent = favoriteStorageError;

  const profileVote = document.createElement('div');
  profileVote.className = 'profile-vote';
  const voteButton = createTextElement('button', 'local-vote-button profile-vote-button', '');
  voteButton.type = 'button';
  const voteCount = createTextElement('span', 'local-vote-count', '');
  const voteStatus = createTextElement('p', 'profile-vote-status', voteStorageError);
  voteStatus.hidden = !voteStorageError;
  voteButton.addEventListener('click', () => {
    try {
      voteIds = toggleVoteId(player.id);
      voteStorageError = '';
      voteStatus.textContent = '';
      voteStatus.hidden = true;
    } catch (error) {
      voteStorageError = error.message;
      voteStatus.textContent = voteStorageError;
      voteStatus.hidden = false;
      console.error('Não foi possível registrar o voto local.', error);
    }
    updateVoteControl(voteButton, voteCount);
  });
  updateVoteControl(voteButton, voteCount);
  profileVote.append(voteButton, voteCount);

  const details = document.createElement('dl');
  details.className = 'profile-details';
  [
    ['Nacionalidade', player.nacionalidade],
    ['Data de nascimento', new Date(`${player.data_nascimento}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })],
    ['Posição', player.posicao],
    ['Clube atual ou último clube', player.clube_atual_ou_ultimo]
  ].forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'profile-detail';
    row.append(createTextElement('dt', '', label), createTextElement('dd', '', value));
    details.append(row);
  });

  const statistics = document.createElement('div');
  statistics.className = 'player-stats profile-stats';
  statistics.append(
    createStatistic('GOLS', player.gols),
    createStatistic('ASSISTÊNCIAS', player.assistencias),
    createStatistic('TÍTULOS', player.titulos)
  );

  const awards = document.createElement('section');
  awards.className = 'profile-awards';
  awards.append(createTextElement('h2', '', 'Prêmios individuais'));
  const awardsList = document.createElement('ul');
  player.premios_individuais.forEach((award) => {
    awardsList.append(createTextElement('li', '', award));
  });
  if (player.premios_individuais.length === 0) {
    awardsList.append(createTextElement('li', '', 'Nenhum prêmio cadastrado'));
  }
  awards.append(awardsList);

  content.append(favoriteButton, favoriteStatus, profileVote, voteStatus, details, statistics, awards);
  layout.append(portrait, content);
  profileContainer.replaceChildren(layout);
  profileContainer.hidden = false;
  discussionPlayerName.textContent = player.nome;
  discussionSection.hidden = false;
}

async function loadPlayer() {
  try {
    const playerId = new URLSearchParams(window.location.search).get('id');
    if (!playerId) throw new Error('O endereço não informa o ID do jogador.');

    const response = await fetch('data/jogadores.json');
    if (!response.ok) throw new Error(`A solicitação do JSON falhou: HTTP ${response.status}`);

    const players = await response.json();
    if (!Array.isArray(players)) throw new Error('O arquivo de jogadores não contém uma lista válida.');

    const player = players.find((item) => item.id === playerId);
    if (!player) throw new Error('O jogador solicitado não foi encontrado.');

    try {
      favoriteIds = readFavoriteIds();
    } catch (error) {
      favoriteStorageError = error.message;
    }
    try {
      voteIds = readVoteIds();
    } catch (error) {
      voteStorageError = error.message;
    }

    renderProfile(player);
    renderComments();
    document.title = `${player.nome} — Panteão FC`;
    profileStatus.hidden = true;
  } catch (error) {
    console.error('Não foi possível carregar a ficha do jogador.', error);
    profileStatus.textContent = 'Não foi possível carregar esta ficha. Volte à lista e tente novamente.';
  }
}

commentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!currentPlayer) return;

  try {
    addComment(currentPlayer.id, commentInput.value);
    commentInput.value = '';
    commentStatus.textContent = 'Comentário salvo somente neste navegador.';
    commentStatus.hidden = false;
    commentStatus.classList.remove('has-error');
    renderComments();
  } catch (error) {
    console.error('Não foi possível publicar o comentário local.', error);
    commentStatus.textContent = error.message;
    commentStatus.hidden = false;
    commentStatus.classList.add('has-error');
  }
});

commentsList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-comment]');
  if (!button || !currentPlayer) return;

  try {
    deleteComment(currentPlayer.id, button.dataset.deleteComment);
    commentStatus.textContent = 'Comentário removido deste navegador.';
    commentStatus.hidden = false;
    commentStatus.classList.remove('has-error');
    renderComments();
  } catch (error) {
    console.error('Não foi possível excluir o comentário local.', error);
    commentStatus.textContent = error.message;
    commentStatus.hidden = false;
    commentStatus.classList.add('has-error');
  }
});

loadPlayer();
