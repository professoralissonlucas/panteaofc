const votesStorageKey = 'panteao.votes.v1';
const commentsStorageKey = 'panteao.comments.v1';

function readStoredJson(key, fallback, description) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch (error) {
    console.error(`Não foi possível ler ${description} do LocalStorage.`, error);
    throw new Error(`Não foi possível ler ${description} salvos neste navegador.`);
  }
}

function writeStoredJson(key, value, description) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Não foi possível salvar ${description} no LocalStorage.`, error);
    throw new Error(`Não foi possível salvar ${description} neste navegador.`);
  }
}

export function readVoteIds() {
  const ids = readStoredJson(votesStorageKey, [], 'os votos');
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
    throw new TypeError('Os votos salvos precisam ser uma lista de IDs.');
  }
  return [...new Set(ids)];
}

export function toggleVoteId(playerId) {
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new TypeError('O ID do jogador é inválido.');
  }

  const voteIds = readVoteIds();
  const updatedIds = voteIds.includes(playerId)
    ? voteIds.filter((id) => id !== playerId)
    : [...voteIds, playerId];
  writeStoredJson(votesStorageKey, updatedIds, 'os votos');
  return updatedIds;
}

function readCommentStore() {
  const comments = readStoredJson(commentsStorageKey, {}, 'os comentários');
  const isValidStore = comments
    && typeof comments === 'object'
    && !Array.isArray(comments)
    && Object.values(comments).every((list) => Array.isArray(list)
      && list.every((comment) => comment
        && typeof comment.id === 'string'
        && typeof comment.text === 'string'
        && typeof comment.createdAt === 'string'
        && !Number.isNaN(Date.parse(comment.createdAt))));

  if (!isValidStore) {
    throw new TypeError('Os comentários salvos têm um formato inválido.');
  }
  return comments;
}

export function readComments(playerId) {
  const store = readCommentStore();
  const comments = Object.prototype.hasOwnProperty.call(store, playerId) ? store[playerId] : [];
  return [...comments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addComment(playerId, text) {
  const normalizedText = text.trim();
  if (!normalizedText || normalizedText.length > 500) {
    throw new TypeError('O comentário deve ter entre 1 e 500 caracteres.');
  }

  const comments = readCommentStore();
  const playerComments = Object.prototype.hasOwnProperty.call(comments, playerId) ? comments[playerId] : [];
  playerComments.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: normalizedText,
    createdAt: new Date().toISOString()
  });
  comments[playerId] = playerComments;
  writeStoredJson(commentsStorageKey, comments, 'os comentários');
  return readComments(playerId);
}

export function deleteComment(playerId, commentId) {
  const comments = readCommentStore();
  const playerComments = Object.prototype.hasOwnProperty.call(comments, playerId) ? comments[playerId] : [];
  comments[playerId] = playerComments.filter((comment) => comment.id !== commentId);
  writeStoredJson(commentsStorageKey, comments, 'os comentários');
  return readComments(playerId);
}
