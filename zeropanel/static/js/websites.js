// ZeroPanel v2.0 - 网站管理逻辑

let websites = [];

// 加载网站列表
async function loadWebsites() {
    try {
        const response = await fetch('/api/websites');
        const data = await response.json();
        websites = data.websites || [];
        renderWebsiteList();
    } catch (error) {
        showToast('加载网站列表失败', 'error');
    }
}

// 渲染网站列表
function renderWebsiteList() {
    const tbody = document.getElementById('website-list');
    
    if (websites.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-row">
                <td colspan="7">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" width="48" height="48" stroke="#4a4a6a" stroke-width="2" fill="none">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="2" y1="12" x2="22" y2="12"/>
                            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                        </svg>
                        <p>暂无网站，点击上方按钮创建</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = websites.map(site => `
        <tr>
            <td>${site.domain}</td>
            <td>:${site.port || '8080'}</td>
            <td>${site.root_path}</td>
            <td>
                ${site.site_type === 'nodejs'
                    ? 'Node.js' + (site.node_running
                        ? '<br><small style="color:#27ae60">进程运行中</small>'
                        : '<br><small style="color:#e74c3c">进程未运行</small>')
                    : 'PHP ' + (site.php_version || '')}
            </td>
            <td>
                <span class="badge ${site.status === 'running' ? 'badge-success' : 'badge-error'}">
                    ${site.status === 'running' ? '运行中' : '已停止'}
                </span>
            </td>
            <td>
                ${site.db_name ? `
                    <div class="db-info">
                        <div>数据库: ${site.db_name}</div>
                        <div>用户: ${site.db_user}</div>
                        <div class="db-password">密码: ${site.db_password || '-'}</div>
                    </div>
                ` : '-'}
            </td>
            <td>${site.created_at || '-'}</td>
            <td>
                <div class="action-btns">
                    <button class="action-btn" onclick="startWebsite('${site.id}')">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none">
                            <polygon points="5 3 19 12 5 21 5 3"/>
                        </svg>
                        启动
                    </button>
                    <button class="action-btn" onclick="stopWebsite('${site.id}')">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none">
                            <rect x="6" y="4" width="4" height="16"/>
                            <rect x="14" y="4" width="4" height="16"/>
                        </svg>
                        停止
                    </button>
                    ${site.db_name ? `
                    <button class="action-btn" onclick="resetDbPassword('${site.id}')">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                        </svg>
                        重置数据库密码
                    </button>
                    ` : ''}
                    <button class="action-btn danger" onclick="deleteWebsite('${site.id}')">
                        <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                        删除
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// 显示创建弹窗
function showCreateModal() {
    document.getElementById('create-modal').classList.add('show');
    document.getElementById('domain').value = '';
    document.getElementById('root').value = '';
    document.getElementById('php_version').value = '8.0';
    document.getElementById('site_type').value = 'php';
    document.getElementById('node_start_cmd').value = '';
    document.getElementById('app_port').value = '3000';
    document.getElementById('create-database').checked = false;
    document.getElementById('db-password').value = '';
    document.getElementById('db-password-row').style.display = 'none';
    toggleSiteType('php');
}

// 切换运行环境：PHP / Node.js
function toggleSiteType(type) {
    const isNode = type === 'nodejs';
    document.getElementById('php-version-group').style.display = isNode ? 'none' : 'block';
    document.getElementById('create-db-group').style.display = isNode ? 'none' : 'block';
    document.getElementById('db-password-row').style.display = isNode ? 'none' : (document.getElementById('create-database').checked ? 'block' : 'none');
    document.getElementById('node-cmd-group').style.display = isNode ? 'block' : 'none';
    document.getElementById('node-port-group').style.display = isNode ? 'block' : 'none';
}

// 隐藏创建弹窗
function hideCreateModal() {
    document.getElementById('create-modal').classList.remove('show');
}

// 创建网站
document.getElementById('create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const domain = document.getElementById('domain').value;
    const port = document.getElementById('port').value;
    const root = document.getElementById('root').value;
    const php_version = document.getElementById('php_version').value;
    const create_database = document.getElementById('create-database').checked;
    const db_password = document.getElementById('db-password').value;
    const site_type = document.getElementById('site_type').value;
    const node_start_cmd = document.getElementById('node_start_cmd').value;
    const app_port = document.getElementById('app_port').value;
    
    try {
        const response = await fetch('/api/websites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ domain, port: parseInt(port), root, php_version, create_database, db_password, site_type, node_start_cmd, app_port: parseInt(app_port || 3000) })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('网站创建成功', 'success');
            hideCreateModal();
            loadWebsites();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('网络错误', 'error');
    }
});

// 启动网站
async function startWebsite(id) {
    try {
        const response = await fetch(`/api/websites/${id}/start`, { method: 'POST' });
        const data = await response.json();
        
        if (data.success) {
            showToast('网站已启动', 'success');
            loadWebsites();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('网络错误', 'error');
    }
}

// 停止网站
async function stopWebsite(id) {
    try {
        const response = await fetch(`/api/websites/${id}/stop`, { method: 'POST' });
        const data = await response.json();
        
        if (data.success) {
            showToast('网站已停止', 'success');
            loadWebsites();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('网络错误', 'error');
    }
}

// 删除网站
async function deleteWebsite(id) {
    if (!confirm('确定要删除这个网站吗？')) return;
    
    try {
        const response = await fetch(`/api/websites/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
            showToast('网站已删除', 'success');
            loadWebsites();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('网络错误', 'error');
    }
}

// 重置数据库密码
async function resetDbPassword(id) {
    if (!confirm('确定要重置该网站数据库密码吗？')) return;

    try {
        const response = await fetch(`/api/websites/${id}/db-reset`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
        });

        const data = await response.json();
        if (data.success) {
            showToast(`新密码: ${data.password}`, 'success', 5000);
            loadWebsites();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        showToast('网络错误', 'error');
    }
}

// 切换数据库密码输入框显示
document.getElementById('create-database').addEventListener('change', function() {
    const isNode = document.getElementById('site_type').value === 'nodejs';
    if (!isNode) {
        document.getElementById('db-password-row').style.display = this.checked ? 'block' : 'none';
    }
});

// 初始化
document.addEventListener('DOMContentLoaded', loadWebsites);