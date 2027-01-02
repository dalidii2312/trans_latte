"use strict";

const $ = (id) => document.getElementById(id);

async function init() {
  // Проверка авторизации и прав админа
  const session = await Auth.validSession();
  if (!session) {
    location.replace(Auth.loginUrl("admin.html"));
    return;
  }

  const admin = await Profile.isAdmin();
  if (!admin) {
    alert("Доступ запрещен: требуются права администратора.");
    location.replace("./");
    return;
  }

  // Рендер шапки аутентификации
  $("authEmail").textContent = session.user.email;
  $("logoutBtn").onclick = async () => {
    await Auth.signOut();
    location.replace("./");
  };

  // Переключение вкладок (имитация браузера)
  const tabs = document.querySelectorAll(".btab");
  const sections = {
    users: $("secUsers"),
    books: $("secBooks"),
    settings: $("secSettings")
  };

  function switchTab(tabName) {
    tabs.forEach((t) => {
      const active = t.dataset.tab === tabName;
      t.classList.toggle("btab--active", active);
    });
    Object.entries(sections).forEach(([name, sec]) => {
      sec.hidden = name !== tabName;
    });
    const urlText = `https://trans-latte.pages.dev/admin.html#${tabName}`;
    $("browserUrl").textContent = urlText;
    history.replaceName ? history.replaceName(null, "", `#${tabName}`) : (location.hash = tabName);
  }

// Загрузка книг при переходе на вкладку
  let booksLoaded = false;
  tabs.forEach((t) => {
    t.onclick = (e) => {
      e.preventDefault();
      switchTab(t.dataset.tab);
      if (t.dataset.tab === "books" && !booksLoaded) {
        loadBooks();
        booksLoaded = true;
      }
    };
  });

  const initialHash = location.hash.replace("#", "") || "users";
  if (sections[initialHash]) switchTab(initialHash);
  if (initialHash === "books" && !booksLoaded) {
    loadBooks();
    booksLoaded = true;
  }

  // Загрузка пользователей
  await loadUsers();

  // Кнопка обновления книг
  $("refreshBooksBtn").onclick = () => loadBooks();
  $("addBookBtn").onclick = () => openBookModal(null);
  $("bookModalClose").onclick = () => $("bookModal").close();
  $("bookModalCancel").onclick = () => $("bookModal").close();
  $("bookModal").onclick = (e) => { if (e.target === $("bookModal")) $("bookModal").close(); };

  $("addDataPropBtn").onclick = () => addDataPropertyRow("", "");

  $("bookForm").onsubmit = async (e) => {
    e.preventDefault();
    await saveBookFromModal();
  };


  // Тема
  $("themeToggle").onclick = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  };
  try {
    const saved = localStorage.getItem("theme");
    if (saved) document.documentElement.dataset.theme = saved;
  } catch {}
}

async function loadUsers() {
  const status = $("userStatus");
  const table = $("usersTable");
  const body = $("usersBody");

  status.textContent = "Загрузка списка пользователей…";
  table.hidden = true;

  try {
    const users = await Profile.listUsers();
    if (!users.length) {
      status.textContent = "Пользователи не найдены.";
      return;
    }

    status.textContent = `Всего пользователей: ${users.length}`;
    table.hidden = false;

    body.innerHTML = users.map((u) => {
      const date = new Date(u.created_at).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
      const badgeClass = u.role === "admin" ? "role-badge--admin" : u.role === "translator" ? "role-badge--translator" : "role-badge--reader";
      return `
        <tr>
          <td><strong>${esc(u.email)}</strong><br><small class="muted">ID: ${u.id}</small></td>
          <td><span class="role-badge ${badgeClass}">${u.role}</span></td>
          <td>${date}</td>
          <td>
            <select class="role-select" data-user-id="${u.id}" style="padding: 4px 8px; font-size: .85rem;">
              <option value="reader" ${u.role === "reader" ? "selected" : ""}>reader (Пользователь)</option>
              <option value="translator" ${u.role === "translator" ? "selected" : ""}>translator (Переводчик)</option>
              <option value="admin" ${u.role === "admin" ? "selected" : ""}>admin (Администратор)</option>
            </select>
          </td>
        </tr>
      `;
    }).join("");

    // Обработчик изменения роли
    body.querySelectorAll(".role-select").forEach((sel) => {
      sel.onchange = async () => {
        const userId = sel.dataset.userId;
        const newRole = sel.value;
        const prevRole = sel.querySelector("[selected]")?.value;
        if (!confirm(`Изменить роль пользователя на "${newRole}"?`)) {
          sel.value = sel.querySelector("[selected]")?.value || prevRole;
          return;
        }
        try {
          await Profile.updateRole(userId, newRole);
          alert("Роль успешно обновлена!");
          await loadUsers();
        } catch (err) {
          alert(`Ошибка: ${err.message}`);
          await loadUsers();
        }
      };
    });

  } catch (err) {
    status.textContent = `Ошибка загрузки: ${err.message}`;
  }
}

// --- Управление книгами ---
let currentBooksCache = [];

async function loadBooks() {
  const status = $("bookStatus");
  const table = $("booksTable");
  const head = $("booksHead");
  const body = $("booksBody");

  status.textContent = "Загрузка книг…";
  table.hidden = true;

  try {
    const s = await Profile.validToken();
    if (!s) throw new Error("Не авторизован");

    const res = await fetch(`${SUPABASE_URL}/rest/v1/books?select=*&order=created_at.desc`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${s.access_token}` }
    });
    if (!res.ok) throw new Error("Не удалось загрузить книги");
    const books = await res.json();
    currentBooksCache = books;

    if (!books.length) {
      status.textContent = "Книг пока нет. Нажмите «+ Добавить книгу» сверху.";
      return;
    }

    status.textContent = `Всего книг: ${books.length}`;
    table.hidden = false;

    const dataKeysSet = new Set();
    books.forEach((b) => {
      if (b.data && typeof b.data === "object") {
        Object.keys(b.data).forEach((k) => dataKeysSet.add(k));
      }
    });
    const dynamicKeys = Array.from(dataKeysSet);

    head.innerHTML = `
      <tr>
        <th>Название</th>
        <th>Автор</th>
        <th>Год</th>
        <th>Категория</th>
        <th>Рейтинг</th>
        <th>Файл</th>
        <th>Обложка</th>
        ${dynamicKeys.map((k) => `<th>data.${esc(k)}</th>`).join("")}
        <th style="text-align: right;">Действия</th>
      </tr>
    `;

    body.innerHTML = books.map((b) => {
      const dataObj = b.data || {};
      const dynamicCells = dynamicKeys.map((k) => `<td>${esc(dataObj[k] ?? "")}</td>`).join("");
      return `
        <tr data-book-id="${b.id}">
          <td><strong>${esc(b.title)}</strong></td>
          <td>${esc(b.author)}</td>
          <td>${b.year ?? ""}</td>
          <td>${esc(b.category ?? "")}</td>
          <td>${b.rating_avg ?? 0}</td>
          <td>${b.file_url ? `<a href="${esc(b.file_url)}" target="_blank">ссылка</a>` : "—"}</td>
          <td>${b.cover_url ? `<a href="${esc(b.cover_url)}" target="_blank">обложка</a>` : "—"}</td>
          ${dynamicCells}
          <td style="text-align: right; white-space: nowrap;">
            <button class="btn btn--ghost" data-action="edit" data-id="${b.id}" style="padding: 4px 8px; font-size: .8rem;">✏️ Изменить</button>
            <button class="btn btn--ghost" data-action="delete" data-id="${b.id}" style="padding: 4px 8px; font-size: .8rem; color: #d6336c;">🗑️</button>
          </td>
        </tr>
      `;
    }).join("");

    body.querySelectorAll("button[data-action]").forEach((btn) => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === "edit") {
        btn.onclick = () => {
          const book = currentBooksCache.find((x) => x.id === id);
          if (book) openBookModal(book);
        };
      } else if (action === "delete") {
        btn.onclick = async () => {
          if (!confirm("Удалить эту книгу?")) return;
          try {
            const token = await Profile.validToken();
            const r = await fetch(`${SUPABASE_URL}/rest/v1/books?id=eq.${id}`, {
              method: "DELETE",
              headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token.access_token}` }
            });
            if (!r.ok) throw new Error("Не удалось удалить книгу");
            alert("Книга удалена!");
            await loadBooks();
          } catch (err) {
            alert(`Ошибка: ${err.message}`);
          }
        };
      }
    });

  } catch (err) {
    status.textContent = `Ошибка загрузки книг: ${err.message}`;
  }
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

init();
