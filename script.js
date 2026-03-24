const STORAGE_KEY = "vercel-test2-board-posts-v1";
const DEFAULT_CATEGORIES = ["공지", "자유", "질문", "후기"];

const seedPosts = [
  {
    id: "seed-1",
    title: "게시판 오픈 안내",
    author: "관리자",
    category: "공지",
    content:
      "새 게시판이 열렸습니다.\n\n공지, 자유글, 질문, 후기 성격에 맞게 글을 나눠서 올려 주세요.",
    createdAt: "2026-03-24T09:00:00.000Z",
    updatedAt: null,
  },
  {
    id: "seed-2",
    title: "Vercel 배포 속도 어떤가요?",
    author: "민욱",
    category: "질문",
    content:
      "정적 사이트 기준으로는 상당히 빠른 편이었습니다.\n\n혹시 다른 분들은 어느 정도 체감하셨는지 궁금합니다.",
    createdAt: "2026-03-24T09:35:00.000Z",
    updatedAt: null,
  },
  {
    id: "seed-3",
    title: "첫 배포 후기 공유",
    author: "지은",
    category: "후기",
    content:
      "GitHub 저장소 연결만 끝나면 배포 과정이 꽤 단순했습니다.\n\n정적 페이지 테스트에는 충분히 빠르고 편했습니다.",
    createdAt: "2026-03-24T10:10:00.000Z",
    updatedAt: null,
  },
];

const state = {
  posts: loadPosts(),
  selectedId: null,
  editingId: null,
  search: "",
  category: "all",
};

const refs = {
  totalPosts: document.querySelector("#total-posts"),
  filteredPosts: document.querySelector("#filtered-posts"),
  categoryCount: document.querySelector("#category-count"),
  latestPostDate: document.querySelector("#latest-post-date"),
  resultLabel: document.querySelector("#result-label"),
  filters: document.querySelector("#category-filters"),
  postList: document.querySelector("#post-list"),
  detailPanel: document.querySelector("#detail-panel"),
  form: document.querySelector("#post-form"),
  formHeading: document.querySelector("#form-heading"),
  submitButton: document.querySelector("#submit-button"),
  resetButton: document.querySelector("#reset-button"),
  searchInput: document.querySelector("#search-input"),
  postId: document.querySelector("#post-id"),
  title: document.querySelector("#title"),
  author: document.querySelector("#author"),
  categoryField: document.querySelector("#category"),
  content: document.querySelector("#content"),
};

initialize();

function initialize() {
  if (!state.posts.length) {
    state.posts = clonePosts(seedPosts);
    savePosts();
  }

  state.posts = sortPosts(state.posts);
  state.selectedId = state.posts[0]?.id ?? null;
  bindEvents();
  render();
}

function bindEvents() {
  refs.form.addEventListener("submit", handleSubmit);
  refs.resetButton.addEventListener("click", resetForm);
  refs.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    render();
  });
}

function handleSubmit(event) {
  event.preventDefault();

  const title = refs.title.value.trim();
  const author = refs.author.value.trim();
  const category = refs.categoryField.value;
  const content = refs.content.value.trim();

  if (!title || !author || !content) {
    return;
  }

  if (state.editingId) {
    state.posts = state.posts.map((post) =>
      post.id === state.editingId
        ? {
            ...post,
            title,
            author,
            category,
            content,
            updatedAt: new Date().toISOString(),
          }
        : post
    );
    state.selectedId = state.editingId;
  } else {
    const newPost = {
      id: createId(),
      title,
      author,
      category,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: null,
    };

    state.posts = [newPost, ...state.posts];
    state.selectedId = newPost.id;
  }

  state.posts = sortPosts(state.posts);
  state.editingId = null;
  savePosts();
  refs.form.reset();
  refs.postId.value = "";
  render();
}

function resetForm() {
  state.editingId = null;
  refs.form.reset();
  refs.postId.value = "";
  updateFormMode();
}

function render() {
  const filteredPosts = getFilteredPosts();
  syncSelection(filteredPosts);
  renderSummary(filteredPosts);
  renderFilters();
  renderList(filteredPosts);
  renderDetail(filteredPosts);
  updateFormMode();
}

function renderSummary(filteredPosts) {
  refs.totalPosts.textContent = String(state.posts.length);
  refs.filteredPosts.textContent = String(filteredPosts.length);
  refs.categoryCount.textContent = String(getCategories().length);
  refs.latestPostDate.textContent = state.posts[0]
    ? formatShortDate(state.posts[0].createdAt)
    : "-";
  refs.resultLabel.textContent = `${filteredPosts.length} posts`;
}

function renderFilters() {
  refs.filters.innerHTML = "";

  const categories = ["all", ...getCategories()];
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-chip";
    button.textContent = category === "all" ? "전체" : category;

    if (state.category === category) {
      button.classList.add("is-active");
    }

    button.addEventListener("click", () => {
      state.category = category;
      render();
    });

    refs.filters.appendChild(button);
  });
}

function renderList(filteredPosts) {
  refs.postList.innerHTML = "";

  if (!filteredPosts.length) {
    const emptyCard = document.createElement("div");
    emptyCard.className = "empty-card";
    emptyCard.innerHTML =
      "<h3>조건에 맞는 글이 없습니다.</h3><p>검색어를 줄이거나 다른 카테고리를 선택해 보세요.</p>";
    refs.postList.appendChild(emptyCard);
    return;
  }

  filteredPosts.forEach((post, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "post-card";
    button.style.setProperty("--index", String(index));

    if (post.id === state.selectedId) {
      button.classList.add("is-active");
    }

    const top = document.createElement("div");
    top.className = "post-card__top";

    const pill = document.createElement("span");
    pill.className = `category-pill ${getCategoryTone(post.category)}`;
    pill.textContent = post.category;

    const date = document.createElement("span");
    date.textContent = formatListDate(post.createdAt);

    const title = document.createElement("h3");
    title.className = "post-card__title";
    title.textContent = post.title;

    const meta = document.createElement("div");
    meta.className = "post-card__meta";
    meta.append(createMetaText(post.author), createMetaText(formatDetailDate(post.createdAt)));

    const excerpt = document.createElement("p");
    excerpt.className = "post-card__excerpt";
    excerpt.textContent = makeExcerpt(post.content);

    top.append(pill, date);
    button.append(top, title, meta, excerpt);

    button.addEventListener("click", () => {
      state.selectedId = post.id;
      render();
    });

    refs.postList.appendChild(button);
  });
}

function renderDetail(filteredPosts) {
  refs.detailPanel.innerHTML = "";

  const selectedPost = filteredPosts.find((post) => post.id === state.selectedId);

  if (!selectedPost) {
    refs.detailPanel.innerHTML =
      '<div class="empty-detail"><p class="section-kicker">Detail</p><h2>선택된 글이 없습니다.</h2><p>목록에서 글을 선택하거나 새 글을 작성하면 상세 내용이 표시됩니다.</p></div>';
    return;
  }

  const kicker = document.createElement("p");
  kicker.className = "section-kicker";
  kicker.textContent = "Detail";

  const title = document.createElement("h2");
  title.textContent = selectedPost.title;

  const meta = document.createElement("div");
  meta.className = "detail-meta";

  const category = document.createElement("span");
  category.className = `category-pill ${getCategoryTone(selectedPost.category)}`;
  category.textContent = selectedPost.category;

  const author = createMetaText(`작성자 ${selectedPost.author}`);
  const created = createMetaText(`등록 ${formatDetailDate(selectedPost.createdAt)}`);

  meta.append(category, author, created);

  if (selectedPost.updatedAt) {
    meta.append(createMetaText(`수정 ${formatDetailDate(selectedPost.updatedAt)}`));
  }

  const content = document.createElement("div");
  content.className = "detail-content";
  content.textContent = selectedPost.content;

  const actions = document.createElement("div");
  actions.className = "detail-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "button button-secondary";
  editButton.textContent = "수정하기";
  editButton.addEventListener("click", () => startEdit(selectedPost.id));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "button button-danger";
  deleteButton.textContent = "삭제하기";
  deleteButton.addEventListener("click", () => deletePost(selectedPost.id));

  actions.append(editButton, deleteButton);
  refs.detailPanel.append(kicker, title, meta, content, actions);
}

function startEdit(postId) {
  const post = state.posts.find((item) => item.id === postId);
  if (!post) {
    return;
  }

  state.editingId = post.id;
  state.selectedId = post.id;
  refs.postId.value = post.id;
  refs.title.value = post.title;
  refs.author.value = post.author;
  refs.categoryField.value = post.category;
  refs.content.value = post.content;
  updateFormMode();
  refs.title.focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deletePost(postId) {
  const post = state.posts.find((item) => item.id === postId);
  if (!post) {
    return;
  }

  const confirmed = window.confirm(`"${post.title}" 글을 삭제할까요?`);
  if (!confirmed) {
    return;
  }

  state.posts = state.posts.filter((item) => item.id !== postId);
  state.editingId = state.editingId === postId ? null : state.editingId;
  state.posts = sortPosts(state.posts);
  savePosts();
  resetForm();
  render();
}

function updateFormMode() {
  const editing = Boolean(state.editingId);
  refs.formHeading.textContent = editing ? "글 수정" : "새 글 작성";
  refs.submitButton.textContent = editing ? "수정 내용 저장" : "글 게시하기";
  refs.resetButton.textContent = editing ? "수정 취소" : "입력 초기화";
}

function syncSelection(filteredPosts) {
  if (!filteredPosts.length) {
    state.selectedId = null;
    return;
  }

  if (!filteredPosts.some((post) => post.id === state.selectedId)) {
    state.selectedId = filteredPosts[0].id;
  }
}

function getFilteredPosts() {
  return state.posts.filter((post) => {
    const matchesCategory =
      state.category === "all" ? true : post.category === state.category;

    const searchTarget = `${post.title} ${post.author} ${post.content}`.toLowerCase();
    const matchesSearch = state.search ? searchTarget.includes(state.search) : true;

    return matchesCategory && matchesSearch;
  });
}

function getCategories() {
  const categories = new Set(DEFAULT_CATEGORIES);
  state.posts.forEach((post) => categories.add(post.category));
  return Array.from(categories);
}

function loadPosts() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return clonePosts(seedPosts);
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return clonePosts(seedPosts);
    }

    return parsed
      .map((post) => ({
        id: String(post.id ?? createId()),
        title: String(post.title ?? "").trim(),
        author: String(post.author ?? "").trim(),
        category: String(post.category ?? "자유").trim() || "자유",
        content: String(post.content ?? "").trim(),
        createdAt: String(post.createdAt ?? new Date().toISOString()),
        updatedAt: post.updatedAt ? String(post.updatedAt) : null,
      }))
      .filter((post) => post.title && post.author && post.content);
  } catch (error) {
    return clonePosts(seedPosts);
  }
}

function savePosts() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.posts));
}

function sortPosts(posts) {
  return [...posts].sort(
    (left, right) => new Date(right.createdAt) - new Date(left.createdAt)
  );
}

function clonePosts(posts) {
  return posts.map((post) => ({ ...post }));
}

function createId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `post-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function makeExcerpt(content) {
  const compact = content.replace(/\s+/g, " ").trim();
  return compact.length > 110 ? `${compact.slice(0, 110)}...` : compact;
}

function formatShortDate(dateString) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric",
  }).format(new Date(dateString));
}

function formatListDate(dateString) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(dateString));
}

function formatDetailDate(dateString) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateString));
}

function createMetaText(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span;
}

function getCategoryTone(category) {
  if (category === "질문" || category === "후기") {
    return "category-pill--teal";
  }

  if (category === "자유") {
    return "category-pill--plain";
  }

  return "";
}
