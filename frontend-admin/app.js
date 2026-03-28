(function () {
  const $ = id => document.getElementById(id) || document.querySelector(id);
  const API = (typeof window !== 'undefined' && window.API_BASE) || '/api';
  const auth = window.auth;

  function escapeHtml(s) { if (s == null) return ''; const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function levelBadge(level) { const m = { SCS: 'bg-indigo-500/20 text-indigo-300', CODS: 'bg-violet-500/20 text-violet-300', ODS: 'bg-fuchsia-500/20 text-fuchsia-300', EBOM: 'bg-amber-500/20 text-amber-300', PART: 'bg-zinc-500/20 text-zinc-300' }; return m[level] || 'bg-zinc-500/20 text-zinc-300'; }
  function roleBadge(role) { const m = { admin: 'bg-indigo-500/20 text-indigo-300', user: 'bg-emerald-500/20 text-emerald-300', viewer: 'bg-zinc-500/20 text-zinc-300' }; return m[role] || 'bg-zinc-500/20 text-zinc-300'; }
  function statusBadge(status) { return status === 'active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'; }
  function normalize(item) { return { id: item.id ?? item.Id, level: item.level ?? item.Level, code: item.code ?? item.Code, name: item.name ?? item.Name, spec: item.spec ?? item.Spec, quantity: item.quantity ?? item.Quantity, unit: item.unit ?? item.Unit, parentCode: item.parentCode ?? item.ParentCode }; }

  const selectStyle = "appearance-none cursor-pointer bg-no-repeat";
  const selectBg = "background-image: url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2371717a%27 stroke-width=%272%27%3e%3cpolyline points=%276 9 12 15 18 9%27/%3e%3c/svg%3e'); background-position: right 0.5rem center; background-size: 1rem;";

  // Modal helper
  function showModal(title, content, onSave, wide = false) {
    let modal = $('global-modal');
    if (!modal) {
      const div = document.createElement('div');
      div.innerHTML = `<div id="global-modal" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center z-50"><div id="modal-container" class="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg mx-4 shadow-2xl transform transition-all max-h-[90vh] flex flex-col"><div class="px-6 py-4 border-b border-zinc-800 flex items-center justify-between flex-shrink-0"><h2 id="modal-title" class="text-lg font-semibold text-white"></h2><button id="modal-close" class="text-zinc-500 hover:text-white transition"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div><div id="modal-body" class="p-6 overflow-y-auto flex-1"></div><div class="px-6 py-4 border-t border-zinc-800 flex justify-end gap-3 flex-shrink-0"><button id="modal-cancel" class="px-4 py-2 rounded-lg border border-zinc-700 text-zinc-400 hover:bg-zinc-800 text-sm transition">取消</button><button id="modal-save" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition">保存</button></div></div></div>`;
      document.body.appendChild(div.firstChild);
      modal = $('global-modal');
    }
    const container = $('modal-container');
    container.classList.remove('max-w-lg', 'max-w-2xl');
    container.classList.add(wide ? 'max-w-2xl' : 'max-w-lg');
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = content;
    modal.classList.remove('hidden'); modal.classList.add('flex');
    const close = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };
    $('modal-close').onclick = close;
    $('modal-cancel').onclick = close;
    $('modal-save').onclick = () => { if (onSave) onSave(close); };
    return close;
  }

  function confirmModal(title, message, onConfirm) {
    let modal = $('confirm-modal');
    if (!modal) {
      const div = document.createElement('div');
      div.innerHTML = `<div id="confirm-modal" class="fixed inset-0 bg-black/60 backdrop-blur-sm hidden items-center justify-center z-50"><div class="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm mx-4 p-6 shadow-2xl"><div class="text-center"><div class="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4"><svg class="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg></div><h3 id="confirm-title" class="text-lg font-semibold text-white mb-2"></h3><p id="confirm-msg" class="text-zinc-400 text-sm mb-6"></p></div><div class="flex gap-3"><button id="confirm-cancel" class="flex-1 px-4 py-2.5 rounded-lg border border-zinc-700 text-zinc-400 hover:bg-zinc-800 text-sm transition">取消</button><button id="confirm-ok" class="flex-1 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm transition">确定</button></div></div></div>`;
      document.body.appendChild(div.firstChild);
      modal = $('confirm-modal');
    }
    $('confirm-title').textContent = title;
    $('confirm-msg').textContent = message;
    modal.classList.remove('hidden'); modal.classList.add('flex');
    const close = () => { modal.classList.add('hidden'); modal.classList.remove('flex'); };
    $('confirm-cancel').onclick = close;
    $('confirm-ok').onclick = () => { close(); if (onConfirm) onConfirm(); };
  }

  function toast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = `fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg z-50 transform transition-all ${type === 'success' ? 'bg-emerald-600' : 'bg-red-600'} text-white text-sm`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 2500);
  }

  // --- Login Page ---
  function renderLogin() {
    document.getElementById('app').innerHTML = `
      <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 px-4">
        <div class="w-full max-w-md">
          <div class="text-center mb-8"><h1 class="text-2xl font-semibold text-white tracking-tight">BOM 管理系统</h1><p class="text-zinc-400 text-sm mt-1">电梯企业物料清单管理平台</p></div>
          <div class="bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-2xl p-8 shadow-2xl">
            <form id="login-form" class="space-y-5">
              <div><label class="block text-sm font-medium text-zinc-300 mb-2">用户名</label><input id="login-username" type="text" autocomplete="username" required class="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition" placeholder="请输入用户名" /></div>
              <div><label class="block text-sm font-medium text-zinc-300 mb-2">密码</label><input id="login-password" type="password" autocomplete="current-password" required class="w-full px-4 py-3 bg-zinc-800/50 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition" placeholder="请输入密码" /></div>
              <div id="login-error" class="text-red-400 text-sm hidden"></div>
              <button type="submit" id="login-btn" class="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition">登录</button>
            </form>
          </div>
          <p class="text-zinc-500 text-xs text-center mt-6">测试账号: admin / admin123 &nbsp;|&nbsp; test / test123</p>
        </div>
      </div>`;
    const form = $('login-form'), errEl = $('login-error'), btn = $('login-btn');
    form.onsubmit = async (e) => { e.preventDefault(); errEl.classList.add('hidden'); btn.disabled = true; btn.textContent = '登录中...';
      try { await auth.login($('login-username').value.trim(), $('login-password').value); renderApp(); } catch (err) { errEl.textContent = err.message || '登录失败'; errEl.classList.remove('hidden'); }
      btn.disabled = false; btn.textContent = '登录';
    };
  }

  // --- Main App Layout ---
  let rolesCache = [];
  const hasPerm = (p) => auth.hasPermission(p);
  
  function renderApp() {
    const user = auth.getUser();
    const showUsers = hasPerm('user:view');
    const showRoles = hasPerm('role:view');
    
    document.getElementById('app').innerHTML = `
      <div class="flex min-h-screen">
        <aside class="w-56 flex-shrink-0 bg-zinc-900/95 border-r border-zinc-800 flex flex-col">
          <div class="p-5 border-b border-zinc-800"><h1 class="text-lg font-semibold text-white">BOM 管理</h1><p class="text-zinc-500 text-xs mt-0.5">电梯企业物料清单</p></div>
          <nav class="flex-1 p-3 space-y-1">
            <a href="#" data-nav="bom" class="nav-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-zinc-300 hover:bg-zinc-800/50 hover:text-white transition"><svg class="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>物料清单</a>
            ${showUsers || showRoles ? '<div class="pt-4 pb-2"><span class="px-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">系统管理</span></div>' : ''}
            ${showUsers ? '<a href="#" data-nav="users" class="nav-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-zinc-300 hover:bg-zinc-800/50 hover:text-white transition"><svg class="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>用户管理</a>' : ''}
            ${showRoles ? '<a href="#" data-nav="roles" class="nav-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-zinc-300 hover:bg-zinc-800/50 hover:text-white transition"><svg class="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>角色管理</a>' : ''}
          </nav>
        </aside>
        <div class="flex-1 flex flex-col min-w-0">
          <header class="h-14 flex-shrink-0 flex items-center justify-between px-6 bg-zinc-900/50 border-b border-zinc-800">
            <span class="text-zinc-400 text-sm">SCS → CODS → ODS → EBOM → PART</span>
            <div class="flex items-center gap-4"><span class="text-zinc-400 text-sm">${escapeHtml(user?.displayName || user?.username || '')}</span><button id="btn-logout" class="text-zinc-400 hover:text-white text-sm transition">退出</button></div>
          </header>
          <main class="flex-1 p-6 overflow-auto bg-zinc-950/50"><div id="content"></div></main>
        </div>
      </div>`;
    document.querySelector('[data-nav="bom"]').classList.add('bg-indigo-600/20', 'text-indigo-300');
    document.querySelectorAll('.nav-link').forEach(link => {
      link.onclick = (e) => { e.preventDefault(); document.querySelectorAll('.nav-link').forEach(l => { l.classList.remove('bg-indigo-600/20', 'text-indigo-300'); l.classList.add('text-zinc-300'); }); link.classList.add('bg-indigo-600/20', 'text-indigo-300'); link.classList.remove('text-zinc-300');
        const nav = link.dataset.nav;
        if (nav === 'bom') renderBomContent(); else if (nav === 'users') renderUsersContent(); else if (nav === 'roles') renderRolesContent();
      };
    });
    $('btn-logout').onclick = () => { auth.clear(); renderLogin(); };
    loadRolesCache().then(() => renderBomContent());
  }

  async function loadRolesCache() { try { const r = await auth.apiFetch('/role'); if (r.ok) rolesCache = await r.json(); } catch {} }

  // --- BOM Content ---
  function fetchBom() {
    const level = $('level-filter')?.value, keyword = $('keyword')?.value;
    const params = new URLSearchParams(); if (level) params.set('level', level); if (keyword) params.set('keyword', keyword);
    return auth.apiFetch('/bom' + (params.toString() ? '?' + params : '')).then(r => { if (r.status === 401) { auth.clear(); renderLogin(); throw new Error('请重新登录'); } if (!r.ok) throw new Error('API ' + r.status); return r.json(); }).then(data => Array.isArray(data) ? data : []);
  }

  function loadBom() {
    const tbody = $('table-body'); if (tbody) tbody.innerHTML = '<tr><td colspan="9" class="py-12 text-center text-zinc-500">加载中...</td></tr>';
    const canEdit = hasPerm('bom:edit'), canDel = hasPerm('bom:delete');
    fetchBom().then(list => {
      const arr = list.map(normalize), tb = $('table-body'); if (!tb) return;
      if (!arr.length) { tb.innerHTML = '<tr><td colspan="9" class="py-12 text-center text-zinc-500">暂无数据</td></tr>'; return; }
      tb.innerHTML = arr.map(item => `<tr class="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition"><td class="py-4 px-4 text-zinc-500 text-sm">${item.id}</td><td class="py-4 px-4"><span class="px-2.5 py-1 rounded-md text-xs font-medium ${levelBadge(item.level)}">${item.level}</span></td><td class="py-4 px-4 font-medium text-white">${escapeHtml(item.code)}</td><td class="py-4 px-4 text-zinc-300">${escapeHtml(item.name)}</td><td class="py-4 px-4 text-zinc-500">${escapeHtml(item.spec || '-')}</td><td class="py-4 px-4 text-zinc-500">${item.quantity ?? '-'}</td><td class="py-4 px-4 text-zinc-500">${escapeHtml(item.unit || '-')}</td><td class="py-4 px-4 text-zinc-500">${escapeHtml(item.parentCode || '-')}</td><td class="py-4 px-4">${canEdit ? `<button class="edit-btn text-indigo-400 hover:text-indigo-300 mr-3 text-sm" data-id="${item.id}">编辑</button>` : ''}${canDel ? `<button class="del-btn text-red-400 hover:text-red-300 text-sm" data-id="${item.id}">删除</button>` : ''}${!canEdit && !canDel ? '<span class="text-zinc-600 text-sm">-</span>' : ''}</td></tr>`).join('');
      if (canEdit) tb.querySelectorAll('.edit-btn').forEach(b => b.onclick = () => openBomEdit(Number(b.dataset.id)));
      if (canDel) tb.querySelectorAll('.del-btn').forEach(b => b.onclick = () => confirmModal('删除确认', '确定要删除该物料记录吗？', () => deleteBom(Number(b.dataset.id))));
    }).catch(() => { const tb = $('table-body'); if (tb) tb.innerHTML = '<tr><td colspan="9" class="py-12 text-center text-red-400">加载失败</td></tr>'; });
  }

  function renderBomContent() {
    const canAdd = hasPerm('bom:add'), canImport = hasPerm('bom:import');
    $('content').innerHTML = `<div class="max-w-6xl mx-auto"><div class="mb-6 flex flex-wrap items-center justify-between gap-4"><h2 class="text-xl font-semibold text-white">物料清单</h2><div class="flex flex-wrap items-center gap-4"><button id="btn-refresh" class="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition">刷新</button><select id="level-filter" class="px-4 py-2 pr-8 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${selectStyle}" style="${selectBg}"><option value="">全部层级</option><option value="SCS">SCS</option><option value="CODS">CODS</option><option value="ODS">ODS</option><option value="EBOM">EBOM</option><option value="PART">PART</option></select><input id="keyword" type="text" placeholder="搜索编码/名称" class="px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 placeholder-zinc-500 text-sm w-44 focus:outline-none focus:ring-1 focus:ring-indigo-500" /><button id="btn-search" class="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition">查询</button>${canAdd ? '<button id="btn-add" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition">新增</button>' : ''}${canImport ? `<select id="import-level" class="px-4 py-2 pr-8 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm ${selectStyle}" style="${selectBg}"><option value="SCS">SCS</option><option value="CODS">CODS</option><option value="ODS">ODS</option><option value="EBOM">EBOM</option><option value="PART">PART</option></select><label class="px-4 py-2 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 text-white text-sm cursor-pointer transition">导入 Excel<input id="file-import" type="file" accept=".xlsx,.xls" class="hidden" /></label>` : ''}</div></div><div class="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-zinc-800"><th class="text-left py-3 px-4 font-medium text-zinc-500">ID</th><th class="text-left py-3 px-4 font-medium text-zinc-500">层级</th><th class="text-left py-3 px-4 font-medium text-zinc-500">编码</th><th class="text-left py-3 px-4 font-medium text-zinc-500">名称</th><th class="text-left py-3 px-4 font-medium text-zinc-500">规格</th><th class="text-left py-3 px-4 font-medium text-zinc-500">数量</th><th class="text-left py-3 px-4 font-medium text-zinc-500">单位</th><th class="text-left py-3 px-4 font-medium text-zinc-500">上级编码</th><th class="text-left py-3 px-4 font-medium text-zinc-500 w-32">操作</th></tr></thead><tbody id="table-body"></tbody></table></div></div></div>`;
    $('btn-refresh').onclick = loadBom; $('btn-search').onclick = loadBom;
    if (canAdd) $('btn-add').onclick = () => openBomEdit(null);
    if (canImport) $('file-import').onchange = async (e) => { const file = e.target.files?.[0]; if (!file) return; const fd = new FormData(); fd.append('file', file); try { const r = await auth.apiFetch('/bom/import/' + $('import-level').value, { method: 'POST', body: fd }); const data = await r.json().catch(() => ({})); if (!r.ok) throw new Error(data.message || '导入失败'); toast('导入成功，共 ' + (data.imported ?? 0) + ' 条'); loadBom(); } catch (err) { toast(err.message, 'error'); } e.target.value = ''; };
    loadBom();
  }

  function openBomEdit(id) {
    const isEdit = id !== null;
    const formHtml = `<div class="space-y-4"><div><label class="block text-sm text-zinc-400 mb-1.5">层级</label><select id="f-level" class="w-full px-4 py-2.5 pr-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm ${selectStyle}" style="${selectBg}"><option value="SCS">SCS</option><option value="CODS">CODS</option><option value="ODS">ODS</option><option value="EBOM">EBOM</option><option value="PART">PART</option></select></div><div><label class="block text-sm text-zinc-400 mb-1.5">编码</label><input id="f-code" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="唯一编码" ${isEdit ? 'readonly' : ''} /></div><div><label class="block text-sm text-zinc-400 mb-1.5">名称</label><input id="f-name" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="物料名称" /></div><div class="grid grid-cols-2 gap-4"><div><label class="block text-sm text-zinc-400 mb-1.5">规格</label><input id="f-spec" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="规格型号" /></div><div><label class="block text-sm text-zinc-400 mb-1.5">数量</label><input id="f-qty" type="number" step="any" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="数量" /></div></div><div class="grid grid-cols-2 gap-4"><div><label class="block text-sm text-zinc-400 mb-1.5">单位</label><input id="f-unit" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="如：个、套" /></div><div><label class="block text-sm text-zinc-400 mb-1.5">上级编码</label><input id="f-parent" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="父级编码" /></div></div></div>`;
    const close = showModal(isEdit ? '编辑物料' : '新增物料', formHtml, async (done) => {
      const body = { level: $('f-level').value, code: $('f-code').value.trim(), name: $('f-name').value.trim(), spec: $('f-spec').value.trim() || null, quantity: parseFloat($('f-qty').value) || null, unit: $('f-unit').value.trim() || null, parentCode: $('f-parent').value.trim() || null };
      if (!body.code || !body.name) { toast('编码和名称必填', 'error'); return; }
      try { const r = await auth.apiFetch(isEdit ? '/bom/' + id : '/bom', { method: isEdit ? 'PUT' : 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }); if (!r.ok) { const t = await r.text(); throw new Error(t || '保存失败'); } done(); toast('保存成功'); loadBom(); } catch (err) { toast(err.message, 'error'); }
    });
    if (isEdit) { auth.apiFetch('/bom/' + id).then(r => r.json()).then(item => { $('f-level').value = item.level ?? item.Level; $('f-code').value = item.code ?? item.Code; $('f-name').value = item.name ?? item.Name; $('f-spec').value = item.spec ?? ''; $('f-qty').value = item.quantity ?? ''; $('f-unit').value = item.unit ?? ''; $('f-parent').value = item.parentCode ?? ''; }).catch(() => toast('获取数据失败', 'error')); }
  }

  function deleteBom(id) { auth.apiFetch('/bom/' + id, { method: 'DELETE' }).then(r => { if (r.ok) { toast('删除成功'); loadBom(); } else r.text().then(t => toast(t || '删除失败', 'error')); }).catch(() => toast('删除失败', 'error')); }

  // --- Users Management ---
  let usersData = [];
  function loadUsers() {
    const tbody = $('users-body'); if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="py-12 text-center text-zinc-500">加载中...</td></tr>';
    const canEdit = hasPerm('user:edit'), canDel = hasPerm('user:delete');
    auth.apiFetch('/user').then(r => { if (r.status === 401) { auth.clear(); renderLogin(); return; } if (r.status === 403) { toast('无权限访问', 'error'); return; } return r.json(); }).then(list => {
      usersData = list || [];
      const tb = $('users-body'); if (!tb) return;
      if (!usersData.length) { tb.innerHTML = '<tr><td colspan="6" class="py-12 text-center text-zinc-500">暂无数据</td></tr>'; return; }
      tb.innerHTML = usersData.map(u => `<tr class="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition"><td class="py-4 px-4 text-zinc-500">${u.id}</td><td class="py-4 px-4 text-white font-medium">${escapeHtml(u.username)}</td><td class="py-4 px-4 text-zinc-300">${escapeHtml(u.displayName)}</td><td class="py-4 px-4"><span class="px-2.5 py-1 rounded-md text-xs font-medium ${roleBadge(u.role)}">${escapeHtml(rolesCache.find(r => r.code === u.role)?.name || u.role)}</span></td><td class="py-4 px-4"><span class="px-2.5 py-1 rounded-md text-xs font-medium ${statusBadge(u.status)}">${u.status === 'active' ? '启用' : '禁用'}</span></td><td class="py-4 px-4">${canEdit ? `<button class="edit-user text-indigo-400 hover:text-indigo-300 mr-3 text-sm" data-id="${u.id}">编辑</button>` : ''}${canDel && u.username !== 'admin' ? `<button class="del-user text-red-400 hover:text-red-300 text-sm" data-id="${u.id}">删除</button>` : ''}${!canEdit && !canDel ? '<span class="text-zinc-600 text-sm">-</span>' : ''}</td></tr>`).join('');
      if (canEdit) tb.querySelectorAll('.edit-user').forEach(b => b.onclick = () => openUserEdit(Number(b.dataset.id)));
      if (canDel) tb.querySelectorAll('.del-user').forEach(b => b.onclick = () => confirmModal('删除确认', '确定要删除该用户吗？', () => deleteUser(Number(b.dataset.id))));
    }).catch(() => { const tb = $('users-body'); if (tb) tb.innerHTML = '<tr><td colspan="6" class="py-12 text-center text-red-400">加载失败</td></tr>'; });
  }

  function renderUsersContent() {
    const canAdd = hasPerm('user:add');
    $('content').innerHTML = `<div class="max-w-5xl mx-auto"><div class="mb-6 flex items-center justify-between"><h2 class="text-xl font-semibold text-white">用户管理</h2>${canAdd ? '<button id="btn-add-user" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>新增用户</button>' : ''}</div><div class="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"><table class="w-full text-sm"><thead><tr class="border-b border-zinc-800"><th class="text-left py-3 px-4 font-medium text-zinc-500">ID</th><th class="text-left py-3 px-4 font-medium text-zinc-500">用户名</th><th class="text-left py-3 px-4 font-medium text-zinc-500">显示名称</th><th class="text-left py-3 px-4 font-medium text-zinc-500">角色</th><th class="text-left py-3 px-4 font-medium text-zinc-500">状态</th><th class="text-left py-3 px-4 font-medium text-zinc-500 w-32">操作</th></tr></thead><tbody id="users-body"></tbody></table></div></div>`;
    if (canAdd) $('btn-add-user').onclick = () => openUserEdit(null);
    loadUsers();
  }

  function openUserEdit(id) {
    const isEdit = id !== null;
    const roleOpts = rolesCache.map(r => `<option value="${r.code}">${escapeHtml(r.name)}</option>`).join('');
    const formHtml = `<div class="space-y-4"><div><label class="block text-sm text-zinc-400 mb-1.5">用户名</label><input id="f-username" type="text" autocomplete="off" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="登录用户名" ${isEdit ? 'readonly' : ''} /></div><div><label class="block text-sm text-zinc-400 mb-1.5">显示名称</label><input id="f-displayname" type="text" autocomplete="off" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="用户昵称" /></div><div><label class="block text-sm text-zinc-400 mb-1.5">${isEdit ? '新密码（留空不修改）' : '密码'}</label><input id="f-password" type="text" autocomplete="new-password" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" style="-webkit-text-security: disc;" placeholder="${isEdit ? '留空则不修改密码' : '登录密码'}" /></div><div class="grid grid-cols-2 gap-4"><div><label class="block text-sm text-zinc-400 mb-1.5">角色</label><select id="f-role" class="w-full px-4 py-2.5 pr-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm ${selectStyle}" style="${selectBg}">${roleOpts}</select></div><div><label class="block text-sm text-zinc-400 mb-1.5">状态</label><select id="f-status" class="w-full px-4 py-2.5 pr-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm ${selectStyle}" style="${selectBg}"><option value="active">启用</option><option value="disabled">禁用</option></select></div></div></div>`;
    const close = showModal(isEdit ? '编辑用户' : '新增用户', formHtml, async (done) => {
      const pwd = $('f-password').value;
      const body = { username: $('f-username').value.trim(), displayName: $('f-displayname').value.trim(), password: pwd, role: $('f-role').value, status: $('f-status').value };
      if (!isEdit && (!body.username || !pwd)) { toast('用户名和密码必填', 'error'); return; }
      try { const r = await auth.apiFetch(isEdit ? '/user/' + id : '/user', { method: isEdit ? 'PUT' : 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }); if (!r.ok) { const t = await r.text(); throw new Error(t || '保存失败'); } done(); toast('保存成功'); loadUsers(); } catch (err) { toast(err.message, 'error'); }
    });
    if (isEdit) { const u = usersData.find(x => x.id === id); if (u) { $('f-username').value = u.username; $('f-displayname').value = u.displayName; $('f-role').value = u.role; $('f-status').value = u.status; } }
  }

  function deleteUser(id) { auth.apiFetch('/user/' + id, { method: 'DELETE' }).then(r => { if (r.ok) { toast('删除成功'); loadUsers(); } else r.text().then(t => toast(t || '删除失败', 'error')); }).catch(() => toast('删除失败', 'error')); }

  // --- Roles Management ---
  function loadRoles() {
    const tbody = $('roles-body'); if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="py-12 text-center text-zinc-500">加载中...</td></tr>';
    const canEdit = hasPerm('role:edit'), canDel = hasPerm('role:delete');
    auth.apiFetch('/role').then(r => { if (r.status === 403) { toast('无权限访问', 'error'); return; } return r.json(); }).then(list => {
      rolesCache = list || [];
      const tb = $('roles-body'); if (!tb) return;
      if (!rolesCache.length) { tb.innerHTML = '<tr><td colspan="5" class="py-12 text-center text-zinc-500">暂无数据</td></tr>'; return; }
      tb.innerHTML = rolesCache.map(r => `<tr class="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition"><td class="py-4 px-4 text-white font-medium">${escapeHtml(r.code)}</td><td class="py-4 px-4 text-zinc-300">${escapeHtml(r.name)}</td><td class="py-4 px-4 text-zinc-500 max-w-xs truncate">${escapeHtml(r.description || '-')}</td><td class="py-4 px-4 text-zinc-400">${r.userCount}</td><td class="py-4 px-4">${canEdit ? `<button class="edit-role text-indigo-400 hover:text-indigo-300 mr-3 text-sm" data-id="${r.id}">编辑</button>` : ''}${canDel && r.code !== 'admin' ? `<button class="del-role text-red-400 hover:text-red-300 text-sm" data-id="${r.id}">删除</button>` : ''}${!canEdit && !canDel ? '<span class="text-zinc-600 text-sm">-</span>' : ''}</td></tr>`).join('');
      if (canEdit) tb.querySelectorAll('.edit-role').forEach(b => b.onclick = () => openRoleEdit(Number(b.dataset.id)));
      if (canDel) tb.querySelectorAll('.del-role').forEach(b => b.onclick = () => confirmModal('删除确认', '确定要删除该角色吗？', () => deleteRole(Number(b.dataset.id))));
    }).catch(() => { const tb = $('roles-body'); if (tb) tb.innerHTML = '<tr><td colspan="5" class="py-12 text-center text-red-400">加载失败</td></tr>'; });
  }

  function renderRolesContent() {
    const canAdd = hasPerm('role:add');
    $('content').innerHTML = `<div class="max-w-5xl mx-auto"><div class="mb-6 flex items-center justify-between"><h2 class="text-xl font-semibold text-white">角色管理</h2>${canAdd ? '<button id="btn-add-role" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm transition flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>新增角色</button>' : ''}</div><div class="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"><table class="w-full text-sm"><thead><tr class="border-b border-zinc-800"><th class="text-left py-3 px-4 font-medium text-zinc-500">角色标识</th><th class="text-left py-3 px-4 font-medium text-zinc-500">角色名称</th><th class="text-left py-3 px-4 font-medium text-zinc-500">描述</th><th class="text-left py-3 px-4 font-medium text-zinc-500">用户数</th><th class="text-left py-3 px-4 font-medium text-zinc-500 w-32">操作</th></tr></thead><tbody id="roles-body"></tbody></table></div></div>`;
    if (canAdd) $('btn-add-role').onclick = () => openRoleEdit(null);
    loadRoles();
  }

  function openRoleEdit(id) {
    const isEdit = id !== null;
    const role = isEdit ? rolesCache.find(r => r.id === id) : null;
    const isAdmin = role?.code === 'admin';
    const currentPerms = (role?.permissions || '').split(',').filter(p => p);
    
    const allPerms = [
      { key: 'bom:view', label: '查看' }, { key: 'bom:add', label: '新增' }, { key: 'bom:edit', label: '编辑' }, { key: 'bom:delete', label: '删除' }, { key: 'bom:import', label: '导入' },
      { key: 'user:view', label: '查看' }, { key: 'user:add', label: '新增' }, { key: 'user:edit', label: '编辑' }, { key: 'user:delete', label: '删除' },
      { key: 'role:view', label: '查看' }, { key: 'role:add', label: '新增' }, { key: 'role:edit', label: '编辑' }, { key: 'role:delete', label: '删除' },
    ];
    const permGroups = [
      { name: '物料清单', perms: allPerms.filter(p => p.key.startsWith('bom:')) },
      { name: '用户管理', perms: allPerms.filter(p => p.key.startsWith('user:')) },
      { name: '角色管理', perms: allPerms.filter(p => p.key.startsWith('role:')) },
    ];
    
    const permHtml = permGroups.map(g => `
      <div class="border border-zinc-700 rounded-lg p-3">
        <div class="text-sm font-medium text-zinc-300 mb-2">${g.name}</div>
        <div class="flex flex-wrap gap-3">
          ${g.perms.map(p => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" class="perm-cb w-4 h-4 accent-indigo-500" data-perm="${p.key}" ${currentPerms.includes(p.key) || (!isEdit) && p.key.includes(':view') ? 'checked' : ''} ${isAdmin ? 'disabled' : ''} /><span class="text-sm text-zinc-400">${p.label}</span></label>`).join('')}
        </div>
      </div>
    `).join('');
    
    const formHtml = `<div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm text-zinc-400 mb-1.5">角色标识</label><input id="f-code" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="如：editor" ${isEdit ? 'readonly' : ''} /></div>
        <div><label class="block text-sm text-zinc-400 mb-1.5">角色名称</label><input id="f-name" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="显示名称" /></div>
      </div>
      <div><label class="block text-sm text-zinc-400 mb-1.5">描述</label><input id="f-desc" type="text" class="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500" placeholder="角色描述" /></div>
      <div><label class="block text-sm text-zinc-400 mb-2">权限分配${isAdmin ? ' <span class="text-zinc-500">(管理员权限不可修改)</span>' : ''}</label><div class="space-y-3">${permHtml}</div></div>
    </div>`;
    
    const close = showModal(isEdit ? '编辑角色' : '新增角色', formHtml, async (done) => {
      const perms = []; document.querySelectorAll('.perm-cb:checked').forEach(cb => perms.push(cb.dataset.perm));
      const body = { code: $('f-code').value.trim(), name: $('f-name').value.trim(), description: $('f-desc').value.trim(), permissions: perms.join(',') };
      if (!body.code || !body.name) { toast('角色标识和名称必填', 'error'); return; }
      try { const r = await auth.apiFetch(isEdit ? '/role/' + id : '/role', { method: isEdit ? 'PUT' : 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }); if (!r.ok) { const t = await r.text(); throw new Error(t || '保存失败'); } done(); toast('保存成功'); loadRoles(); loadRolesCache(); } catch (err) { toast(err.message, 'error'); }
    }, true);
    if (role) { $('f-code').value = role.code; $('f-name').value = role.name; $('f-desc').value = role.description || ''; }
  }

  function deleteRole(id) { auth.apiFetch('/role/' + id, { method: 'DELETE' }).then(r => { if (r.ok) { toast('删除成功'); loadRoles(); } else r.text().then(t => toast(t || '删除失败', 'error')); }).catch(() => toast('删除失败', 'error')); }

  // Init
  if (auth.isLoggedIn()) renderApp();
  else renderLogin();
})();
