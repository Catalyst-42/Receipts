import QrScanner from 'qr-scanner';

// DOM references
const reader = document.getElementById('reader');
const manualPanel = document.getElementById('manualPanel');
const fileUploadBtn = document.getElementById('fileUploadBtn');
const manualToggleBtn = document.getElementById('manualToggleBtn');
const cameraToggleBtn = document.getElementById('cameraToggleBtn');
const submitBtn = document.getElementById('submitBtn');
const manualInput = document.getElementById('manualInput');
const fileInput = document.getElementById('fileInput');
const resultDiv = document.getElementById('result');
const receiptCountDiv = document.getElementById('receiptCount');

// Manual fields
const fieldT = document.getElementById('fieldT');
const fieldS = document.getElementById('fieldS');
const fieldFn = document.getElementById('fieldFn');
const fieldI = document.getElementById('fieldI');
const fieldFp = document.getElementById('fieldFp');
const fieldN = document.getElementById('fieldN');

// Auth bar
const authUserIcon = document.getElementById('authUserIcon');
const authUsernameSpan = document.getElementById('authUsername');
const authActionBtn = document.getElementById('authActionBtn');

// Auth modal
const authForm = document.getElementById('authForm');
const authUsernameInput = document.getElementById('authUsernameInput');
const authPassword = document.getElementById('authPassword');
const authUsernameFeedback = document.getElementById('authUsernameFeedback');
const authUsernameSuccess = document.getElementById('authUsernameSuccess');
const authPasswordFeedback = document.getElementById('authPasswordFeedback');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authModeLoginTab = document.getElementById('authModeLoginTab');
const authModeRegisterTab = document.getElementById('authModeRegisterTab');

let scanner = null;
let isScanning = false;
let isBusy = false;
let viewMode = 'camera';
let authToken = localStorage.getItem('authToken');
let authMode = 'login';

// Templates
const OWNER_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Владелец</h6><div>{content}</div></div></div>';
const RECEIPT_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Чек</h6><div>{content}</div></div></div>';
const RETAILER_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Магазин</h6><div>{content}</div></div></div>';
const SHOP_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Адрес</h6><div>{content}</div></div></div>';
const EMPLOYEE_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Сотрудник</h6><div>{content}</div></div></div>';
const ITEMS_CARD_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Товары</h6><div>{content}</div></div></div>';
const LOADING_TEMPLATE = '<div class="text-secondary mt-3"><div class="progress" style="height: 4px;"><div class="progress-bar progress-bar-striped progress-bar-animated" role="progressbar" style="width: 100%"></div></div></div>';
const ERROR_TEMPLATE = '<div class="card bg-dark text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2 text-danger">Ошибка</h6><div class="text-danger">{message}</div></div></div>';

function setFieldError(inputEl, feedbackEl, message) {
  inputEl.classList.add('is-invalid');
  inputEl.classList.remove('is-valid');
  feedbackEl.textContent = message;
}

function setFieldSuccess(inputEl, feedbackEl, message) {
  inputEl.classList.add('is-valid');
  inputEl.classList.remove('is-invalid');
  feedbackEl.textContent = message;
}

function clearFieldState(inputEl) {
  inputEl.classList.remove('is-invalid', 'is-valid');
}

function clearAuthFormState() {
  clearFieldState(authUsernameInput);
  clearFieldState(authPassword);
  authUsernameFeedback.textContent = '';
  authUsernameSuccess.textContent = '';
  authPasswordFeedback.textContent = '';
}

// Busy state
function setBusy(busy) {
  isBusy = busy;
  submitBtn.disabled = busy;
  manualInput.disabled = busy;
  manualToggleBtn.disabled = busy;
  cameraToggleBtn.disabled = busy;
  [fieldT, fieldS, fieldN, fieldFn, fieldI, fieldFp].forEach(field => {
    if (field) field.disabled = busy;
  });
}

// Camera and manual are mutually exclusive
function setViewMode(mode) {
  viewMode = mode;
  reader.classList.toggle('d-none', mode !== 'camera');
  manualPanel.classList.toggle('d-none', mode !== 'manual');
  manualToggleBtn.classList.toggle('btn-secondary', mode === 'manual');
  manualToggleBtn.classList.toggle('btn-primary', mode !== 'manual');
}

// File upload handling
function onFileUploadClick() {
  if (isBusy) return;
  fileInput.click();
}

fileUploadBtn.addEventListener('click', onFileUploadClick);

// File input change handler
fileInput.addEventListener('change', async (event) => {
  if (isBusy) return;
  
  const file = event.target.files[0];
  if (!file) return;
  
  // Check if file is an image
  if (!file.type.startsWith('image/')) {
    resultDiv.innerHTML = createError('Пожалуйста, выберите изображение');
    return;
  }
  
  try {
    setBusy(true);
    resultDiv.innerHTML = LOADING_TEMPLATE;
    
    // Create image element to display preview
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.style.maxWidth = '100%';
    img.style.maxHeight = '300px';
    
    // Try to scan QR code
    try {
      if (typeof QrScanner !== 'undefined') {
        const result = await QrScanner.scanImage(file);
        onFileScanSuccess(result.data || result, result);
      } else {
        throw new Error('QR Scanner not loaded');
      }
    } catch (scanError) {
      setBusy(false);
      // Show image preview if QR scan failed
      resultDiv.innerHTML = `
        <div class="card bg-dark text-white mt-3">
          <div class="card-body p-3">
            <h6 class="card-title mb-2">Загруженное изображение</h6>
            <div>${img.outerHTML}</div>
            <div class="text-warning mt-2">
              <i class="bi bi-exclamation-triangle me-2"></i>
                QR-код не найден. Попробуйте другое изображение.
            </div>
          </div>
        </div>
      `;
    }
  } catch (error) {
    setBusy(false);
    resultDiv.innerHTML = createError(`Ошибка обработки файла: ${error.message || error.toString()}`);
  } finally {
    // Clear the file input to allow re-uploading the same file
    fileInput.value = '';
  }
});

function onFileScanSuccess(decodedText, result) {
  // Don't check isBusy here - we want to allow execution even if busy
  // because this is the result of our scan operation
  
  try {
    // Set the decoded text to manual input and parse fields
    manualInput.value = decodedText;
    
    parseFieldsFromManualInput();
    
    // Reset busy state first
    setBusy(false);
    
    // Immediately send to server - no success message
    fetchReceiptData(decodedText);
    
  } catch (error) {
    setBusy(false);
    resultDiv.innerHTML = createError(`Ошибка при заполнении полей: ${error.message || error.toString()}`);
  }
}

// Pencil: switch to manual view, stop camera if running
async function onManualButtonClick() {
  if (isBusy) return;
  if (viewMode === 'manual') return;

  if (isScanning) await stopScanner();
  isScanning = false;
  setViewMode('manual');
}

manualToggleBtn.addEventListener('click', onManualButtonClick);

// Camera button: switching view never auto-starts capture.
// - From manual -> switch to camera view (camera stays off)
// - In camera on -> stop (view stays)
// - In camera off -> start
async function onCameraButtonClick() {
  if (isBusy) return;

  if (viewMode !== 'camera') {
    setViewMode('camera');
    return;
  }

  if (isScanning) {
    await stopScanner();
  } else {
    await startScanner();
  }
}

cameraToggleBtn.addEventListener('click', onCameraButtonClick);

// Auth tabs
function setAuthMode(mode) {
  authMode = mode;
  clearAuthFormState();

  if (mode === 'login') {
    authModeLoginTab.classList.add('active');
    authModeRegisterTab.classList.remove('active');
    authSubmitBtn.textContent = 'Войти';
  } else {
    authModeRegisterTab.classList.add('active');
    authModeLoginTab.classList.remove('active');
    authSubmitBtn.textContent = 'Зарегистрироваться';
  }
}

authModeLoginTab.addEventListener('click', () => setAuthMode('login'));
authModeRegisterTab.addEventListener('click', () => setAuthMode('register'));

// Auth API
async function login(username, password) {
  const response = await fetch('./auth/login', {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) throw new Error('Неверное имя пользователя или пароль');
  const data = await response.json();
  authToken = data.access_token;
  localStorage.setItem('authToken', authToken);
  updateAuthUI();
}

async function register(username, password) {
  const response = await fetch('./auth/register', {
    method: 'POST',
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) throw new Error('Ошибка регистрации');
}

function logout() {
  authToken = null;
  localStorage.removeItem('authToken');
  updateAuthUI();
}

async function getCurrentUser() {
  if (!authToken) return null;
  try {
    const response = await fetch('./users/me', {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    if (!response.ok) throw new Error('Failed to fetch current user');
    return await response.json();
  } catch (error) {
    return null;
  }
}

function getAuthHeaders() {
  return authToken ? { 'Authorization': `Bearer ${authToken}` } : {};
}

function updateAuthUI() {
  if (authToken) {
    authActionBtn.textContent = 'Выйти';
    authActionBtn.classList.remove('btn-primary');
    authActionBtn.classList.add('btn-danger');

    // Ignore late response if session already changed
    const tokenAtRequest = authToken;

    getCurrentUser().then(user => {
      if (authToken !== tokenAtRequest) return;
      authUsernameSpan.textContent = user ? user.username : 'Пользователь';
      authUserIcon.className = user && user.is_admin
        ? 'bi bi-tools me-2'
        : 'bi bi-person-circle me-2';
    });
  } else {
    authUsernameSpan.textContent = 'Гость';
    authUserIcon.className = 'bi bi-person-circle me-2';
    authActionBtn.textContent = 'Войти';
    authActionBtn.classList.remove('btn-danger');
    authActionBtn.classList.add('btn-primary');
  }
  updateReceiptCount();
}

// Formatting helpers
function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  const str = num.toString();
  
  // Handle decimal numbers - round to 2 decimal places and format properly
  if (str.includes('.')) {
    const parts = str.split('.');
    let integerPart = parts[0];
    let decimalPart = parts[1] ? parts[1].substring(0, 2) : '00';
    
    // Pad decimal part to 2 digits
    if (decimalPart.length === 1) decimalPart += '0';
    if (decimalPart.length === 0) decimalPart = '00';
    
    // Format integer part with spaces
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    
    return `${integerPart}.${decimalPart}`;
  }
  
  // Handle integers - add space separators
  return str.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatOwnerData(owner) {
  return `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${owner.id}<br>
<i class="bi bi-person-circle text-secondary"></i> <span class="text-secondary">Имя:</span> ${owner.username}`;
}

function formatReceiptData(receipt) {
  return `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${receipt.id}<br>
<i class="bi bi-calendar3 text-secondary"></i> <span class="text-secondary">Дата:</span> ${new Date(receipt.t).toLocaleString('ru-RU').replace(',', '')}<br>
<i class="bi bi-cash-coin text-secondary"></i> <span class="text-secondary">Сумма:</span> ${formatNumber(receipt.s)}₽<br>
<i class="bi bi-funnel text-secondary"></i> <span class="text-secondary">ФН:</span> ${receipt.fn}<br>
<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ФД:</span> ${receipt.i}<br>
<i class="bi bi-key text-secondary"></i> <span class="text-secondary">ФП:</span> ${receipt.fp}<br>
<i class="bi bi-calculator text-secondary"></i> <span class="text-secondary">Тип расчёта:</span> ${receipt.n}`;
}

function formatRetailerData(retailer) {
  const name = retailer.name;
  const type = retailer.is_individual ? 'Индивидуальный' : 'Организация';
  return `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${retailer.id}<br>
<i class="bi bi-shop text-secondary"></i> <span class="text-secondary">Название:</span> ${name}<br>
<i class="bi bi-card-text text-secondary"></i> <span class="text-secondary">ИНН:</span> ${retailer.inn}<br>
<i class="bi bi-person text-secondary"></i> <span class="text-secondary">Тип:</span> ${type}`;
}

function formatShopData(shop) {
  return `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${shop.id}<br>
<i class="bi bi-geo-alt text-secondary"></i> <span class="text-secondary">Адрес:</span> ${shop.address}`;
}

function formatEmployeeData(employee) {
  return `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${employee.id}<br>
<i class="bi bi-person-badge text-secondary"></i> <span class="text-secondary">Имя:</span> ${employee.name}`;
}

function formatItemsData(items) {
  if (!items || items.length === 0) return 'Нет товаров';
  return items.map(item => `<i class="bi bi-hash text-secondary"></i> <span class="text-secondary">ID:</span> ${item.id}<br>
<i class="bi bi-cart-plus text-secondary"></i> <span class="text-secondary">Название:</span> ${item.name}<br>
<i class="bi bi-cash-coin text-secondary"></i> <span class="text-secondary">Цена:</span> ${formatNumber(item.price)}₽<br>
<i class="bi bi-plus-circle text-secondary"></i> <span class="text-secondary">Количество:</span> ${item.quantity}<br>
<i class="bi bi-cash-stack text-secondary"></i> <span class="text-secondary">Сумма:</span> ${formatNumber(item.total)}₽<br>
<i class="bi bi-percent text-secondary"></i> <span class="text-secondary">Тип налоговой ставки:</span> ${item.nds}<br>
<i class="bi bi-credit-card text-secondary"></i> <span class="text-secondary">Тип оплаты:</span> ${item.payment}<br>
<i class="bi bi-box text-secondary"></i> <span class="text-secondary">Тип товара:</span> ${item.product}`).join('<br><br>');
}

function createOwnerCard(content) { return OWNER_CARD_TEMPLATE.replace('{content}', content); }
function createReceiptCard(content) { return RECEIPT_CARD_TEMPLATE.replace('{content}', content); }
function createRetailerCard(content) { return RETAILER_CARD_TEMPLATE.replace('{content}', content); }
function createShopCard(content) { return SHOP_CARD_TEMPLATE.replace('{content}', content); }
function createEmployeeCard(content) { return EMPLOYEE_CARD_TEMPLATE.replace('{content}', content); }
function createItemsCard(content) { return ITEMS_CARD_TEMPLATE.replace('{content}', content); }
function createError(message) { return ERROR_TEMPLATE.replace('{message}', message); }

function createBeautifulCards(data) {
  let html = '';
  
  // Handle simple message
  if (data.message) {
    return `<div class="card bg-success text-white mt-3"><div class="card-body p-3"><h6 class="card-title mb-2">Успешно</h6><div>${data.message}</div></div></div>`;
  }
  
  if (data.owner) html += createOwnerCard(formatOwnerData(data.owner));
  if (data.receipt) html += createReceiptCard(formatReceiptData(data.receipt));
  if (data.items && data.items.length > 0) html += createItemsCard(formatItemsData(data.items));
  if (data.retailer) html += createRetailerCard(formatRetailerData(data.retailer));
  if (data.shop) html += createShopCard(formatShopData(data.shop));
  if (data.employee) html += createEmployeeCard(formatEmployeeData(data.employee));
  return html;
}

// QR scanner
async function onScanSuccess(decodedText) {
  if (isBusy) return;
  manualInput.value = decodedText;
  parseFieldsFromManualInput();
  await fetchReceiptData(decodedText);
}

async function fetchReceiptData(qrCode) {
  const wasScanning = isScanning;
  if (wasScanning) await stopScannerInternal();

  setBusy(true);
  resultDiv.innerHTML = LOADING_TEMPLATE;

  try {
    const params = new URLSearchParams(qrCode);
    const url = `/registry/by-fiscal-fields?${params.toString()}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    });

    if (!res.ok) {
      const text = await res.text();
      let message = text || `HTTP error! status: ${res.status}`;
      try {
        const errorData = JSON.parse(text);
        if (errorData.detail && typeof errorData.detail === 'string') message = errorData.detail;
      } catch { /* not JSON */ }
      throw new Error(message);
    }

    const data = await res.json();
    resultDiv.innerHTML = createBeautifulCards(data);
    if (data.receipt) await updateReceiptCount();
  } catch (err) {
    resultDiv.innerHTML = `<div class="card bg-dark text-danger mt-3 border border-danger"><div class="card-body p-3"><h6 class="card-title mb-2 text-danger">Ошибка</h6><div class="text-danger"><i class="bi bi-exclamation-triangle text-danger me-2"></i><span class="text-danger">Причина:</span> ${err.message}</div></div></div>`;
  } finally {
    setBusy(false);
    if (wasScanning) {
      startScanner();
    }
  }
}

function formatTimestampField(value) {
  if (!value) return '';
  return value.replace(/[-:]/g, '');
}

function rebuildManualInputFromFields() {
  const params = new URLSearchParams();

  const t = formatTimestampField(fieldT.value.trim());
  if (t) params.set('t', t);

  if (fieldS.value.trim() !== '') params.set('s', fieldS.value.trim());
  if (fieldFn.value.trim() !== '') params.set('fn', fieldFn.value.trim());
  if (fieldI.value.trim() !== '') params.set('i', fieldI.value.trim());
  if (fieldFp.value.trim() !== '') params.set('fp', fieldFp.value.trim());
  if (fieldN.value.trim() !== '') params.set('n', fieldN.value.trim());

  manualInput.value = params.toString();
}

function parseFieldsFromManualInput() {
  const raw = manualInput.value.trim();
  
  // Check if fields exist
  if (!fieldT || !fieldS || !fieldN || !fieldFn || !fieldI || !fieldFp) {
    console.error('One or more field elements are missing');
    return;
  }
  
  const params = new URLSearchParams(raw);

  fieldT.value = params.get('t') || '';
  fieldS.value = params.get('s') || '';
  fieldN.value = params.get('n') || '';
  fieldFn.value = params.get('fn') || '';
  fieldI.value = params.get('i') || '';
  fieldFp.value = params.get('fp') || '';
}

[fieldT, fieldS, fieldFn, fieldI, fieldFp, fieldN].forEach(field => {
  field.addEventListener('input', rebuildManualInputFromFields);
});

manualInput.addEventListener('input', parseFieldsFromManualInput);

function onManualSubmit() {
  if (isBusy) return;
  const inputValue = manualInput.value.trim();
  if (!inputValue) {
    resultDiv.innerHTML = createError('Пожалуйста, введите данные чека');
    return;
  }
  fetchReceiptData(inputValue);
}

async function startScanner() {
  setBusy(true);

  try {
    if (scanner) await stopScannerInternal();

    const video = document.createElement('video');
    video.style.width = '100%';
    video.style.height = '100%';
    video.style.objectFit = 'cover';
    reader.innerHTML = '';
    reader.appendChild(video);

    scanner = new QrScanner(
      video,
      result => { onScanSuccess(result.data); },
      { highlightScanRegion: false, highlightCodeOutline: false }
    );

    await scanner.start();
    isScanning = true;
    cameraToggleBtn.classList.remove('btn-primary');
    cameraToggleBtn.classList.add('btn-danger');
  } catch (err) {
    resultDiv.innerHTML = createError(err.message || err.toString());
  } finally {
    setBusy(false);
  }
}

async function stopScanner() {
  setBusy(true);
  await stopScannerInternal();
  setBusy(false);
}

// Internal cleanup, doesn't touch busy state
function stopScannerInternal() {
  return new Promise((resolve) => {
    if (scanner) {
      const s = scanner;
      scanner = null;
      const video = reader.querySelector('video');

      const tryStop = (methodName) => {
        if (typeof s[methodName] === 'function') {
          try {
            const result = s[methodName]();
            if (result && typeof result.then === 'function') {
              result
                .then(() => { if (video && video.parentNode) video.remove(); resolve(); })
                .catch(() => { if (video && video.parentNode) video.remove(); resolve(); });
              return true;
            }
          } catch (e) { }
        }
        return false;
      };

      if (tryStop('stop')) return;
      if (tryStop('destroy')) return;

      if (video && video.parentNode) video.remove();
      resolve();
    } else {
      resolve();
    }
  }).then(() => {
    isScanning = false;
    cameraToggleBtn.classList.remove('btn-danger');
    cameraToggleBtn.classList.add('btn-primary');
  });
}

async function updateReceiptCount() {
  try {
    const response = await fetch('/receipts/stats', { headers: getAuthHeaders() });
    const data = await response.json();
    receiptCountDiv.textContent = data.count || '';
  } catch (error) {
    receiptCountDiv.textContent = '';
  }
}

submitBtn.addEventListener('click', onManualSubmit);
window.addEventListener('beforeunload', () => stopScannerInternal());

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAuthFormState();

  if (authMode === 'login') {
    try {
      await login(authUsernameInput.value, authPassword.value);
      const modal = bootstrap.Modal.getInstance(document.getElementById('authModal'));
      modal.hide();
      authForm.reset();
      clearAuthFormState();
    } catch (error) {
      setFieldError(authPassword, authPasswordFeedback, error.message);
    }
  } else {
    try {
      await register(authUsernameInput.value, authPassword.value);
      setFieldSuccess(authUsernameInput, authUsernameSuccess, 'Регистрация успешна, теперь можно войти');
      setAuthMode('login');
    } catch (error) {
      setFieldError(authUsernameInput, authUsernameFeedback, error.message);
    }
  }
});

authActionBtn.addEventListener('click', () => {
  if (authToken) {
    logout();
  } else {
    setAuthMode('login');
    authForm.reset();
    const modal = new bootstrap.Modal(document.getElementById('authModal'));
    modal.show();
  }
});

// Initial render
setViewMode('camera');
updateAuthUI();



// Transaction entry mode
const receiptModeBtn = document.getElementById('receiptModeBtn');
const transactionModeBtn = document.getElementById('transactionModeBtn');
const receiptPanel = document.getElementById('receiptPanel');
const transactionPanel = document.getElementById('transactionPanel');
const transactionForm = document.getElementById('transactionForm');
const transactionDate = document.getElementById('transactionDate');
const transactionTotal = document.getElementById('transactionTotal');
const transactionType = document.getElementById('transactionType');
const transactionNote = document.getElementById('transactionNote');
const transactionNowBtn = document.getElementById('transactionNowBtn');
const transactionSubmitBtn = document.getElementById('transactionSubmitBtn');
const transactionResult = document.getElementById('transactionResult');

function setTransactionDateNow() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  transactionDate.value = localDate.toISOString().slice(0, 16);
}

function showTransactionError(title, message = '') {
  const card = document.createElement('div');
  card.className = 'card bg-dark text-white mt-3';

  const body = document.createElement('div');
  body.className = 'card-body p-3';

  const heading = document.createElement('h6');
  heading.className = 'card-title mb-2 text-danger';
  heading.textContent = title;
  body.appendChild(heading);

  if (message) {
    const details = document.createElement('div');
    details.className = 'text-danger text-break';
    details.textContent = message;
    body.appendChild(details);
  }

  card.appendChild(body);
  transactionResult.replaceChildren(card);
}

function showCreatedTransaction(transaction) {
  const card = document.createElement('div');
  card.className = 'card bg-dark text-white mt-3';

  const body = document.createElement('div');
  body.className = 'card-body p-3';

  const heading = document.createElement('h6');
  heading.className = 'card-title mb-2';
  heading.textContent = 'Транзакция';
  body.appendChild(heading);

  const fields = [
    ['bi-hash', 'ID', transaction.id],
    ['bi-calendar-event', 'Дата и время', transaction.occurred_at],
    ['bi-cash-coin', 'Сумма', `${transaction.total} ₽`],
    ['bi-arrow-left-right', 'Тип операции', transaction.type === 'income' ? 'Приход' : 'Расход'],
    ['bi-card-text', 'Заметка', transaction.note]
  ];

  fields.forEach(([icon, label, value]) => {
    if (value === undefined || value === null || value === '') return;

    const line = document.createElement('div');
    line.className = 'text-break';

    const symbol = document.createElement('i');
    symbol.className = `bi ${icon} text-secondary me-1`;
    line.appendChild(symbol);

    const name = document.createElement('span');
    name.className = 'text-secondary';
    name.textContent = `${label}: `;
    line.appendChild(name);

    const content = document.createElement('span');
    content.textContent = value;
    line.appendChild(content);

    body.appendChild(line);
  });

  card.appendChild(body);
  transactionResult.replaceChildren(card);
}

async function setEntryMode(mode) {
  const isTransaction = mode === 'transaction';

  if (isTransaction && isScanning) {
    await stopScanner();
  }

  receiptPanel.classList.toggle('d-none', isTransaction);
  transactionPanel.classList.toggle('d-none', !isTransaction);
  receiptModeBtn.classList.toggle('active', !isTransaction);
  transactionModeBtn.classList.toggle('active', isTransaction);
  receiptModeBtn.setAttribute('aria-pressed', String(!isTransaction));
  transactionModeBtn.setAttribute('aria-pressed', String(isTransaction));
}

receiptModeBtn.addEventListener('click', () => setEntryMode('receipt'));
transactionModeBtn.addEventListener('click', () => setEntryMode('transaction'));
transactionNowBtn.addEventListener('click', setTransactionDateNow);

transactionForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!authToken) {
    showTransactionError('Для создания транзакции необходимо войти в аккаунт.');
    return;
  }

  if (!transactionForm.reportValidity()) return;

  const params = new URLSearchParams({
    occurred_at: transactionDate.value,
    total: transactionTotal.value,
    type: transactionType.value
  });

  if (transactionNote.value.trim()) {
    params.set('note', transactionNote.value.trim());
  }

  transactionSubmitBtn.disabled = true;
  transactionResult.innerHTML = LOADING_TEMPLATE;

  try {
    const response = await fetch(`./transactions/?${params.toString()}`, {
      method: 'POST',
      headers: { 'Accept': 'application/json', ...getAuthHeaders() }
    });

    if (!response.ok) {
      const responseText = await response.text();
      let message = responseText || `HTTP error! status: ${response.status}`;

      try {
        const errorData = JSON.parse(responseText);
        if (typeof errorData.detail === 'string') {
          message = errorData.detail;
        } else if (Array.isArray(errorData.detail)) {
          message = errorData.detail.map(error => error.msg).join('; ');
        }
      } catch { /* Response is not JSON */ }

      throw new Error(message);
    }

    const data = await response.json();
    showCreatedTransaction(data);
    transactionForm.reset();
    transactionType.value = 'outcome';
  } catch (error) {
    showTransactionError('Не удалось добавить транзакцию', error.message);
  } finally {
    transactionSubmitBtn.disabled = false;
  }
});
