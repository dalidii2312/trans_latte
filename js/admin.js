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

  tabs.forEach((t) => {
    t.onclick = (e) => {
      e.preventDefault();
      switchTab(t.dataset.tab);
    };
  });

  const initialHash = location.hash.replace("#", "") || "users";
  if (sections[initialHash]) switchTab(initialHash);

  // Загрузка пользователей
  await loadUsers();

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

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

init();
