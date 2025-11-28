// State
let accounts = [];
let trades = [];
let currentAccountId = null;
let editingTradeId = null;

// Constants
const STORAGE_KEY_ACCOUNTS = 'tradingJournalAccounts';
const STORAGE_KEY_TRADES = 'tradingJournalData';
const STORAGE_KEY_CURRENT_ACCOUNT = 'tradingJournalCurrentAccountId';

// DOM Elements
const navBtns = document.querySelectorAll('.nav-btn');
const sections = document.querySelectorAll('section');
const tradeForm = document.getElementById('tradeForm');
const tradeHistoryTableBody = document.querySelector('#tradeHistoryTable tbody');
const accountSelect = document.getElementById('accountSelect');
const accountsList = document.getElementById('accountsList');
const addAccountBtn = document.getElementById('addAccountBtn');
const newAccountNameInput = document.getElementById('newAccountName');
const monthFilter = document.getElementById('monthFilter');
const yearFilter = document.getElementById('yearFilter');
const pairStatsTableBody = document.querySelector('#pairStatsTable tbody');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    setupEventListeners();
    renderAll();
});

function loadData() {
    const storedAccounts = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
    const storedTrades = localStorage.getItem(STORAGE_KEY_TRADES);
    const storedCurrentAccount = localStorage.getItem(STORAGE_KEY_CURRENT_ACCOUNT);

    if (storedAccounts) {
        accounts = JSON.parse(storedAccounts);
    } else {
        // Default account
        accounts = [{ id: Date.now().toString(), name: 'Main Account' }];
        saveAccounts();
    }

    if (storedTrades) {
        trades = JSON.parse(storedTrades);
    }

    if (storedCurrentAccount && accounts.find(a => a.id === storedCurrentAccount)) {
        currentAccountId = storedCurrentAccount;
    } else {
        currentAccountId = accounts[0].id;
    }
}

function saveAccounts() {
    localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(accounts));
}

function saveTrades() {
    localStorage.setItem(STORAGE_KEY_TRADES, JSON.stringify(trades));
}

function saveCurrentAccount() {
    localStorage.setItem(STORAGE_KEY_CURRENT_ACCOUNT, currentAccountId);
}

function setupEventListeners() {
    // Navigation
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;

            // Update UI
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            sections.forEach(s => s.classList.remove('active-section'));
            document.getElementById(target).classList.add('active-section');

            // Show/Hide Filters
            const filters = document.getElementById('globalFilters');
            if (target === 'dashboard' || target === 'history') {
                filters.style.display = 'flex';
            } else {
                filters.style.display = 'none';
            }
        });
    });

    // Account Switcher
    accountSelect.addEventListener('change', (e) => {
        currentAccountId = e.target.value;
        saveCurrentAccount();
        renderAll();
    });

    // Add Account
    addAccountBtn.addEventListener('click', () => {
        const name = newAccountNameInput.value.trim();
        if (name) {
            const newAccount = { id: Date.now().toString(), name };
            accounts.push(newAccount);
            saveAccounts();
            newAccountNameInput.value = '';
            renderAccounts();
            renderAccountSelector();
            // Switch to new account
            currentAccountId = newAccount.id;
            saveCurrentAccount();
            accountSelect.value = currentAccountId;
            renderAll();
        }
    });

    // Trade Form
    tradeForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const tradeData = {
            id: editingTradeId || Date.now().toString(),
            accountId: currentAccountId,
            startDate: document.getElementById('startDate').value,
            finishDate: document.getElementById('finishDate').value,
            pair: document.getElementById('pair').value.toUpperCase(),
            direction: document.getElementById('direction').value,
            pnl: parseFloat(document.getElementById('pnl').value),
            risk: parseFloat(document.getElementById('risk').value),
            reward: parseFloat(document.getElementById('reward').value),
            notes: document.getElementById('notes').value
        };

        if (editingTradeId) {
            const index = trades.findIndex(t => t.id === editingTradeId);
            if (index !== -1) {
                trades[index] = tradeData;
            }
            editingTradeId = null;
            document.getElementById('cancelEdit').style.display = 'none';
            tradeForm.querySelector('button[type="submit"]').textContent = 'Kaydet';
        } else {
            trades.push(tradeData);
        }

        saveTrades();
        tradeForm.reset();
        renderAll();
    });

    document.getElementById('cancelEdit').addEventListener('click', () => {
        editingTradeId = null;
        tradeForm.reset();
        document.getElementById('cancelEdit').style.display = 'none';
        tradeForm.querySelector('button[type="submit"]').textContent = 'Kaydet';
    });

    // Filters
    monthFilter.addEventListener('change', () => {
        renderDashboard();
        renderTradeHistory();
    });
    yearFilter.addEventListener('change', () => {
        renderDashboard();
        renderTradeHistory();
    });
}

function renderAll() {
    renderAccountSelector();
    renderAccounts();
    renderTradeHistory();
    renderDateFilters();
    renderDashboard();
}

function renderAccountSelector() {
    accountSelect.innerHTML = accounts.map(acc =>
        `<option value="${acc.id}" ${acc.id === currentAccountId ? 'selected' : ''}>${acc.name}</option>`
    ).join('');
}

function renderAccounts() {
    accountsList.innerHTML = accounts.map(acc => `
        <li>
            <span>${acc.name}</span>
            ${accounts.length > 1 ? `<button class="delete-btn" onclick="deleteAccount('${acc.id}')">Sil</button>` : ''}
        </li>
    `).join('');
}

window.deleteAccount = (id) => {
    if (confirm('Bu hesabı ve tüm işlemlerini silmek istediğinize emin misiniz?')) {
        accounts = accounts.filter(a => a.id !== id);
        trades = trades.filter(t => t.accountId !== id);
        saveAccounts();
        saveTrades();

        if (currentAccountId === id) {
            currentAccountId = accounts[0].id;
            saveCurrentAccount();
        }
        renderAll();
    }
};

function getFilteredTrades() {
    let filtered = trades.filter(t => t.accountId === currentAccountId);

    const month = monthFilter.value;
    const year = yearFilter.value;

    if (month !== 'all' || year !== 'all') {
        filtered = filtered.filter(t => {
            const date = new Date(t.finishDate);
            const m = (date.getMonth() + 1).toString();
            const y = date.getFullYear().toString();

            return (month === 'all' || m === month) && (year === 'all' || y === year);
        });
    }

    return filtered.sort((a, b) => new Date(b.finishDate) - new Date(a.finishDate));
}

function renderTradeHistory() {
    const filteredTrades = getFilteredTrades();

    tradeHistoryTableBody.innerHTML = filteredTrades.map(trade => `
        <tr>
            <td>${new Date(trade.finishDate).toLocaleDateString()}</td>
            <td>${trade.pair}</td>
            <td class="${trade.direction === 'Long' ? 'text-green' : 'text-red'}">${trade.direction}</td>
            <td class="${trade.pnl > 0 ? 'text-green' : 'text-red'}">${trade.pnl > 0 ? '+' : ''}${trade.pnl}</td>
            <td>${trade.risk || 0}R</td>
            <td>${trade.reward || 0}R</td>
            <td>${trade.notes}</td>
            <td>
                <button class="edit-btn" onclick="editTrade('${trade.id}')">Düzenle</button>
                <button class="delete-btn" onclick="deleteTrade('${trade.id}')">Sil</button>
            </td>
        </tr>
    `).join('');
}

window.editTrade = (id) => {
    const trade = trades.find(t => t.id === id);
    if (trade) {
        editingTradeId = id;
        document.getElementById('startDate').value = trade.startDate;
        document.getElementById('finishDate').value = trade.finishDate;
        document.getElementById('pair').value = trade.pair;
        document.getElementById('direction').value = trade.direction;
        document.getElementById('pnl').value = trade.pnl;
        document.getElementById('risk').value = trade.risk || '';
        document.getElementById('reward').value = trade.reward || '';
        document.getElementById('notes').value = trade.notes;

        document.getElementById('cancelEdit').style.display = 'inline-block';
        tradeForm.querySelector('button[type="submit"]').textContent = 'Güncelle';

        // Switch to add trade tab
        document.querySelector('[data-target="add-trade"]').click();
    }
};

window.deleteTrade = (id) => {
    if (confirm('Bu işlemi silmek istediğinize emin misiniz?')) {
        trades = trades.filter(t => t.id !== id);
        saveTrades();
        renderAll();
    }
};

function renderDateFilters() {
    // Collect available months and years from trades
    const accountTrades = trades.filter(t => t.accountId === currentAccountId);
    const years = new Set();
    const months = new Set();

    accountTrades.forEach(t => {
        const d = new Date(t.finishDate);
        years.add(d.getFullYear());
        months.add(d.getMonth() + 1);
    });

    // Preserve selection if possible
    const currentYear = yearFilter.value;
    const currentMonth = monthFilter.value;

    yearFilter.innerHTML = '<option value="all">Tüm Yıllar</option>' +
        Array.from(years).sort().reverse().map(y => `<option value="${y}">${y}</option>`).join('');

    monthFilter.innerHTML = '<option value="all">Tüm Aylar</option>' +
        Array.from(months).sort((a, b) => a - b).map(m => `<option value="${m}">${getMonthName(m)}</option>`).join('');

    if (years.has(parseInt(currentYear))) yearFilter.value = currentYear;
    if (months.has(parseInt(currentMonth))) monthFilter.value = currentMonth;
}

function getMonthName(monthIndex) {
    const names = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    return names[monthIndex - 1];
}

function renderDashboard() {
    const filteredTrades = getFilteredTrades();

    // Global Stats
    const totalTrades = filteredTrades.length;
    const wins = filteredTrades.filter(t => t.pnl > 0).length;
    const winRate = totalTrades > 0 ? ((wins / totalTrades) * 100).toFixed(1) : 0;
    const netPnL = filteredTrades.reduce((sum, t) => sum + t.pnl, 0).toFixed(2);

    // Calculate Avg RR based on Reward field (User input is directly RR)
    let totalRR = 0;
    let rrCount = 0;
    filteredTrades.forEach(t => {
        if (t.reward !== undefined && t.reward !== null && !isNaN(t.reward)) {
            totalRR += t.reward;
            rrCount++;
        }
    });
    const avgRR = rrCount > 0 ? (totalRR / rrCount).toFixed(2) : 0;

    const grossProfit = filteredTrades.filter(t => t.pnl > 0).reduce((sum, t) => sum + t.pnl, 0);
    const grossLoss = Math.abs(filteredTrades.filter(t => t.pnl < 0).reduce((sum, t) => sum + t.pnl, 0));
    const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : grossProfit > 0 ? "∞" : 0;

    document.getElementById('totalTrades').textContent = totalTrades;
    document.getElementById('winRate').textContent = `%${winRate}`;
    document.getElementById('netPnL').textContent = `$${netPnL}`;
    document.getElementById('netPnL').className = netPnL >= 0 ? 'text-green' : 'text-red';
    document.getElementById('avgRR').textContent = `${avgRR}R`;
    document.getElementById('profitFactor').textContent = profitFactor;

    // Pair Stats
    const pairStats = {};
    filteredTrades.forEach(t => {
        if (!pairStats[t.pair]) {
            pairStats[t.pair] = { count: 0, wins: 0, pnl: 0 };
        }
        pairStats[t.pair].count++;
        pairStats[t.pair].pnl += t.pnl;
        if (t.pnl > 0) pairStats[t.pair].wins++;
    });

    pairStatsTableBody.innerHTML = Object.entries(pairStats)
        .sort((a, b) => b[1].pnl - a[1].pnl) // Sort by PnL
        .map(([pair, stats]) => {
            const wr = ((stats.wins / stats.count) * 100).toFixed(1);
            return `
                <tr>
                    <td>${pair}</td>
                    <td>${stats.count}</td>
                    <td>%${wr}</td>
                    <td class="${stats.pnl >= 0 ? 'text-green' : 'text-red'}">${stats.pnl.toFixed(2)}</td>
                </tr>
            `;
        }).join('');
}
