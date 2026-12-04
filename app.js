"use strict";

const USERS_URL = "https://jsonplaceholder.typicode.com/users";
const POSTS_URL = "https://jsonplaceholder.typicode.com/posts";
const loadButton = document.querySelector("#load-users");
const searchInput = document.querySelector("#search");
const usersList = document.querySelector("#users-list");
const usersStatus = document.querySelector("#users-status");
const userCount = document.querySelector("#user-count");
const postsList = document.querySelector("#posts-list");
const postsStatus = document.querySelector("#posts-status");
const postsHeading = document.querySelector("#posts-heading");
const retryPostsButton = document.querySelector("#retry-posts");
let users = [];
let selectedUser = null;
let loadingUsers = false;
let loadingPosts = false;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(node, text, isError = false) {
  node.textContent = text;
  node.classList.toggle("error", isError);
}

function updateButtons() {
  loadButton.disabled = loadingUsers || loadingPosts;
  usersList.querySelectorAll("button").forEach((button) => {
    button.disabled = loadingUsers || loadingPosts;
  });
  retryPostsButton.disabled = loadingUsers || loadingPosts;
}

function renderUsers() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filtered = users.filter((user) => user.name.toLocaleLowerCase().includes(query));
  usersList.replaceChildren();
  userCount.textContent = String(filtered.length);
  for (const user of filtered) {
    const card = element("article", "user-card");
    card.classList.toggle("selected", selectedUser?.id === user.id);
    card.append(
      element("h3", "", user.name),
      element("p", "", `Email: ${user.email}`),
      element("p", "", `Город: ${user.address?.city ?? "Не указан"}`)
    );
    const button = element("button", "", "Показать публикации");
    button.type = "button";
    button.setAttribute("aria-label", `Показать публикации: ${user.name}`);
    button.addEventListener("click", () => loadPosts(user));
    card.append(button);
    usersList.append(card);
  }
  updateButtons();
  return filtered.length;
}

function showSearchResult() {
  const count = renderUsers();
  setStatus(usersStatus, count ? `Показано: ${count} из ${users.length}` : "Пользователи не найдены");
}

function errorMessage(error) {
  return error instanceof TypeError
    ? "Проверьте подключение к интернету и доступность API."
    : error.message;
}

async function loadUsers() {
  if (loadingUsers || loadingPosts) return;
  loadingUsers = true;
  searchInput.disabled = true;
  usersList.setAttribute("aria-busy", "true");
  updateButtons();
  setStatus(usersStatus, "Загрузка...");
  try {
    const response = await fetch(USERS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("API вернул неверный формат данных.");
    users = data;
    selectedUser = null;
    postsList.replaceChildren();
    postsHeading.textContent = "Публикации";
    retryPostsButton.hidden = true;
    setStatus(postsStatus, "Выберите пользователя, чтобы увидеть его публикации.");
    showSearchResult();
  } catch (error) {
    setStatus(usersStatus, `Не удалось загрузить пользователей. ${errorMessage(error)} Нажмите «Загрузить пользователей», чтобы повторить попытку.`, true);
  } finally {
    loadingUsers = false;
    searchInput.disabled = users.length === 0;
    usersList.setAttribute("aria-busy", "false");
    updateButtons();
  }
}

async function loadPosts(user) {
  if (loadingUsers || loadingPosts) return;
  selectedUser = user;
  loadingPosts = true;
  renderUsers();
  postsHeading.textContent = `Публикации: ${user.name}`;
  postsList.replaceChildren();
  retryPostsButton.hidden = true;
  postsList.setAttribute("aria-busy", "true");
  setStatus(postsStatus, "Загрузка...");
  try {
    const response = await fetch(`${POSTS_URL}?userId=${encodeURIComponent(user.id)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("API вернул неверный формат данных.");
    const firstPosts = data.slice(0, 3);
    for (const post of firstPosts) {
      const card = element("article", "post-card");
      card.append(element("h3", "", post.title), element("p", "", post.body));
      postsList.append(card);
    }
    setStatus(postsStatus, firstPosts.length ? `Показаны первые публикации: ${firstPosts.length}` : "Публикации не найдены");
  } catch (error) {
    setStatus(postsStatus, `Не удалось загрузить публикации. ${errorMessage(error)}`, true);
    retryPostsButton.hidden = false;
  } finally {
    loadingPosts = false;
    postsList.setAttribute("aria-busy", "false");
    updateButtons();
  }
}

loadButton.addEventListener("click", loadUsers);
searchInput.addEventListener("input", showSearchResult);
retryPostsButton.addEventListener("click", () => {
  if (selectedUser) loadPosts(selectedUser);
});
