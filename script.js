// SECTION: State & Constants

// In-memory source of truth for todos
// Each todo: { id: string, text: string, completed: boolean, createdAt: number }
let todos = [];

const STORAGE_KEY = "focuslist.todos";

// SECTION: DOM Selection (querySelector)

const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const todoError = document.querySelector("#todo-error");
const todoList = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const clearCompletedBtn = document.querySelector("#clear-completed-btn");

const activeCountEl = document.querySelector("#active-count");
const completedCountEl = document.querySelector("#completed-count");
const totalCountEl = document.querySelector("#total-count");

// SECTION: Local Storage Helpers

function loadTodosFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    // Guard against bad data in storage
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: String(item.id),
      text: String(item.text),
      completed: Boolean(item.completed),
      createdAt: Number(item.createdAt) || Date.now(),
    }));
  } catch (error) {
    console.warn("Failed to parse todos from localStorage", error);
    return [];
  }
}

function saveTodosToStorage() {
  // Data-first: persist the current in-memory array
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// Helper that keeps data, DOM, and storage in sync
function syncAndRender() {
  saveTodosToStorage();
  renderTodos();
  updateCounts();
}

// SECTION: Rendering

function createTodoElement(todo) {
  // DOM creation kept here so the markup lives in exactly one place
  const li = document.createElement("li");
  li.classList.add("todo-item");

  // Attribute manipulation: data-id wires DOM node to data model
  li.dataset.id = todo.id;
  li.setAttribute("aria-label", todo.text);

  if (todo.completed) {
    li.classList.add("todo-item--completed");
  }

  // We use a little bit of innerHTML for structure,
  // but all user-provided text is injected via textContent below
  li.innerHTML = `
    <div class="todo-item__checkbox-wrapper">
      <input type="checkbox" class="todo-item__checkbox" aria-label="Toggle todo" />
    </div>
    <div class="todo-item__text" data-role="todo-text"></div>
    <button type="button" class="todo-item__delete" aria-label="Delete todo">
      ✕
    </button>
    <div class="todo-item__meta">Just now</div>
  `;

  const textEl = li.querySelector("[data-role='todo-text']");
  const checkboxEl = li.querySelector(".todo-item__checkbox");

  // Prevent XSS: use textContent for user-entered text
  textEl.textContent = todo.text;
  checkboxEl.checked = todo.completed;

  return li;
}

function renderTodos() {
  // Clear current DOM list first
  todoList.innerHTML = "";

  if (todos.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  const fragment = document.createDocumentFragment();

  todos.forEach((todo) => {
    const li = createTodoElement(todo);
    fragment.appendChild(li);
  });

  todoList.appendChild(fragment);
}

function updateCounts() {
  const totalCount = todos.length;
  const completedCount = todos.filter((todo) => todo.completed).length;
  const activeCount = totalCount - completedCount;

  totalCountEl.textContent = totalCount;
  completedCountEl.textContent = completedCount;
  activeCountEl.textContent = activeCount;
}

// SECTION: Validation & Feedback

function clearValidation() {
  todoError.textContent = "";
  todoInput.classList.remove("todo-form__input--error");
}

function showValidation(message) {
  todoError.textContent = message;
  todoInput.classList.add("todo-form__input--error");
}

function validateTodoText(rawText) {
  const trimmedText = rawText.trim();

  if (!trimmedText) {
    return { valid: false, message: "Please type a task before adding it." };
  }

  if (trimmedText.length < 3) {
    return {
      valid: false,
      message: "Use at least 3 characters so future-you knows what this means.",
    };
  }

  return { valid: true, message: "" };
}

// SECTION: Core Todo Operations

function addTodo(text) {
  const newTodo = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    completed: false,
    createdAt: Date.now(),
  };

  todos.unshift(newTodo);
  syncAndRender();
}

function toggleTodo(todoId) {
  todos = todos.map((todo) =>
    todo.id === todoId ? { ...todo, completed: !todo.completed } : todo,
  );
  syncAndRender();
}

function deleteTodo(todoId) {
  todos = todos.filter((todo) => todo.id !== todoId);
  syncAndRender();
}

function clearCompletedTodos() {
  todos = todos.filter((todo) => !todo.completed);
  syncAndRender();
}

// SECTION: Event Handlers

function handleFormSubmit(event) {
  event.preventDefault(); // Keep the page from refreshing

  clearValidation();

  const rawText = todoInput.value;
  const { valid, message } = validateTodoText(rawText);

  if (!valid) {
    showValidation(message);
    return;
  }

  addTodo(rawText.trim());
  todoInput.value = "";
  todoInput.focus();
}

function handleListClick(event) {
  // Event delegation: one listener handles all interactions for items

  const target = event.target;

  // If user clicked the delete button or something inside it
  const deleteButton = target.closest(".todo-item__delete");
  if (deleteButton) {
    const todoItem = deleteButton.closest(".todo-item");
    if (!todoItem) return;

    const todoId = todoItem.dataset.id;
    if (!todoId) return;

    deleteTodo(todoId);
    return; // Stop here so we don't also toggle
  }

  // If user clicked the checkbox or its wrapper
  const checkbox = target.closest(".todo-item__checkbox");
  if (checkbox) {
    const todoItem = checkbox.closest(".todo-item");
    if (!todoItem) return;

    const todoId = todoItem.dataset.id;
    if (!todoId) return;

    toggleTodo(todoId);
    return;
  }

  // If they clicked anywhere else on the todo item card
  const todoItem = target.closest(".todo-item");
  if (todoItem) {
    const todoId = todoItem.dataset.id;
    if (!todoId) return;
    toggleTodo(todoId);
  }
}

function handleInputChange() {
  // Clear validation as user edits
  clearValidation();
}

function handleClearCompletedClick() {
  clearCompletedTodos();
}

// SECTION: Initialisation

function init() {
  // Load state from storage first
  todos = loadTodosFromStorage();

  // Render initial UI
  renderTodos();
  updateCounts();

  // Event listeners
  todoForm.addEventListener("submit", handleFormSubmit);
  todoInput.addEventListener("input", handleInputChange);

  // Listens for click, change naturally bubbles for checkbox as click
  todoList.addEventListener("click", handleListClick);

  clearCompletedBtn.addEventListener("click", handleClearCompletedClick);
}

// Kick things off once the script is loaded
init();
