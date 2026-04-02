// ========== PARTÍCULAS DE FUNDO ==========
const canvas = document.getElementById("particles-canvas")
const ctx = canvas.getContext("2d")
let particles = []

function resizeCanvas() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}

function createParticle() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: Math.random() * 2 + 0.5,
    speedX: (Math.random() - 0.5) * 0.3,
    speedY: (Math.random() - 0.5) * 0.3,
    opacity: Math.random() * 0.5 + 0.2,
    pulse: Math.random() * Math.PI * 2,
  }
}

function initParticles() {
  particles = []
  const particleCount = Math.min(60, Math.floor((canvas.width * canvas.height) / 24000))
  for (let i = 0; i < particleCount; i++) {
    particles.push(createParticle())
  }
}

let lastFrame = 0
function drawParticles(now) {
  if (now && now - lastFrame < 33) {
    requestAnimationFrame(drawParticles)
    return
  }
  lastFrame = now || performance.now()
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  particles.forEach((p, index) => {
    p.x += p.speedX
    p.y += p.speedY
    p.pulse += 0.015

    if (p.x < 0) p.x = canvas.width
    if (p.x > canvas.width) p.x = 0
    if (p.y < 0) p.y = canvas.height
    if (p.y > canvas.height) p.y = 0

    const pulseOpacity = p.opacity * (0.5 + 0.5 * Math.sin(p.pulse))

    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(34, 197, 94, ${pulseOpacity})`
    ctx.fill()

    // Conectar partículas próximas
    particles.slice(index + 1).forEach((p2) => {
      const dx = p.x - p2.x
      const dy = p.y - p2.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance < 90) {
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.strokeStyle = `rgba(34, 197, 94, ${0.08 * (1 - distance / 90)})`
        ctx.lineWidth = 0.4
        ctx.stroke()
      }
    })
  })

  requestAnimationFrame(drawParticles)
}
const HELP_CONTENT = {
  categorias: {
    title: "Categorias e Serviços",
    html:
      "<p>Cadastre receitas dos serviços/produtos.</p>" +
      "<ul><li>Receita: clique em ➕ Receita para adicionar.</li>" +
      "<li>Modelo: Fixo/Unitário usa valor direto; Variável usa a tabela.</li>" +
      "<li>Pagamento: escolha PIX, Cartão ou Dinheiro.</li></ul>"
  },
  selecao_mes: {
    title: "Seleção de Mês",
    html:
      "<p>Dados separados por mês.</p>" +
      "<ul><li>Ao trocar o mês, vê o período correspondente.</li></ul>"
  },
  planilha_pix: {
    title: "Planilha PIX",
    html:
      "<p>Informe quantidades/valores recebidos via PIX.</p>"
  },
  planilha_cartao: {
    title: "Planilha Cartão",
    html:
      "<p>Registre receitas recebidas por Cartão.</p>"
  },
  planilha_dinheiro: {
    title: "Planilha Dinheiro",
    html:
      "<p>Controle receitas pagas em dinheiro.</p>"
  },
  planilha_produtos: {
    title: "Planilha de Produtos",
    html:
      "<p>Registre aqui a venda de produtos (pomadas, shampoos, etc).</p>" +
      "<ul><li>O lucro dos produtos é 100% do Igor.</li></ul>"
  },
  relatorio_divisao: {
    title: "Relatório de Divisão (50/50)",
    html:
      "<p>Mostra seu lucro (50% serviços + 100% produtos) e da barbearia (50% serviços).</p>"
  },
  graficos: {
    title: "Gráficos e Análises",
    html:
      "<p>Distribuição, evolução diária e evolução mensal.</p>"
  }
}
function showHelp(topic) {
  const overlay = document.getElementById("help-overlay")
  const titleEl = document.getElementById("help-title")
  const contentEl = document.getElementById("help-content")
  const c = HELP_CONTENT[topic]
  if (!overlay || !titleEl || !contentEl || !c) return
  titleEl.textContent = c.title
  contentEl.innerHTML = c.html
  overlay.classList.add("active")
}
function closeHelp() {
  const overlay = document.getElementById("help-overlay")
  if (overlay) overlay.classList.remove("active")
}

window.addEventListener("resize", () => {
  resizeCanvas()
  initParticles()
})

resizeCanvas()
initParticles()
requestAnimationFrame(drawParticles)

// ========== DADOS E LÓGICA DO APP ==========
const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
const YEAR_START = 2026
const YEAR_END = 2040
const CURRENT_YEAR = new Date().getFullYear()
    let selectedYear = CURRENT_YEAR < YEAR_START ? YEAR_START : CURRENT_YEAR > YEAR_END ? YEAR_END : CURRENT_YEAR

let appData = { 
  period: new Date().getMonth().toString(), 
  months: {} 
}

// Inicializar mês se não existir
function initMonth(m) {
  if (!appData.months[m]) {
    appData.months[m] = { categories: [], data: {} }
  }
}

function getStorageKeyForYear(year) {
  return `barbearia-data-igor-${year}`
}

function getStorageKey() {
  return getStorageKeyForYear(selectedYear)
}

let incomeChart = null,
  paymentChart = null,
  lineChart = null,
  monthlyLineChart = null

function loadData() {
  const saved = localStorage.getItem(getStorageKey()) || localStorage.getItem("barbearia-data-igor")
  if (saved) {
    const parsed = JSON.parse(saved)
    // Migração de dados antigos para a nova estrutura se necessário
    if (parsed.categories && !parsed.months) {
      const currentMonth = parsed.period || new Date().getMonth().toString()
      appData = {
        period: currentMonth,
        months: {
          [currentMonth]: {
            categories: parsed.categories,
            data: parsed.data || {}
          }
        }
      }
    } else {
      appData = parsed
    }
  }
  
  initMonth(appData.period)
  render()
  const overlay = document.getElementById("loading-overlay")
  if (overlay) overlay.style.display = "none"
}

function saveData() {
  localStorage.setItem(getStorageKey(), JSON.stringify(appData))
}

function loadYearData(year) {
  const saved = localStorage.getItem(getStorageKeyForYear(year)) || localStorage.getItem("barbearia-data-igor")
  if (!saved) {
    return { period: new Date().getMonth().toString(), months: {} }
  }
  const parsed = JSON.parse(saved)
  if (parsed.categories && !parsed.months) {
    const currentMonth = parsed.period || new Date().getMonth().toString()
    return {
      period: currentMonth,
      months: {
        [currentMonth]: {
          categories: parsed.categories,
          data: parsed.data || {}
        }
      }
    }
  }
  if (!parsed.months) {
    parsed.months = {}
  }
  if (!parsed.period) {
    parsed.period = new Date().getMonth().toString()
  }
  return parsed
}

function saveYearData(year, data) {
  localStorage.setItem(getStorageKeyForYear(year), JSON.stringify(data))
}

function simulateLoadingAndStart() {
  const overlay = document.getElementById("loading-overlay")
  const percentEl = document.getElementById("loading-percent")
  const fillEl = document.getElementById("loading-fill")
  const scissorEl = document.getElementById("loading-scissor")
  const parentEl = scissorEl ? scissorEl.parentElement : null
  const scissorW = scissorEl ? scissorEl.getBoundingClientRect().width : 320
  const parentW = parentEl ? parentEl.offsetWidth : 420
  const maxTranslate = Math.max(0, parentW - scissorW)

  const duration = 2200
  const start = performance.now()

  const animate = (now) => {
    const t = Math.min(1, (now - start) / duration)
    const p = Math.round(t * 100)
    if (percentEl) percentEl.textContent = p + "%"
    if (fillEl) fillEl.style.width = p + "%"
    if (scissorEl) scissorEl.style.transform = `translate3d(${maxTranslate * t}px,0,0) rotate(${Math.sin(t * Math.PI * 2) * 3}deg)`
    if (t < 1) {
      requestAnimationFrame(animate)
    } else {
      if (overlay) overlay.classList.add("complete")
      if (overlay) overlay.classList.add("hidden")
      setTimeout(() => {
        if (overlay) overlay.style.display = "none"
        if (sessionStorage.getItem("authenticated") === "true") {
          loadData()
        } else {
          showLoginOverlay()
        }
      }, 500)
    }
  }
  requestAnimationFrame(animate)
}
function showLoginOverlay() {
  const overlay = document.getElementById("login-overlay")
  const user = document.getElementById("login-username")
  if (overlay) overlay.classList.add("active")
  if (overlay) overlay.style.visibility = "visible"
  setTimeout(() => { if (user) user.focus() }, 100)
}

function validateLogin(username, password) {
  return password === "Benicio0801"
}

function bindLoginForm() {
  const form = document.getElementById("login-form")
  const overlay = document.getElementById("login-overlay")
  const card = overlay ? overlay.querySelector(".login-card") : null
  const errorEl = document.getElementById("login-error")
  if (!form) return
  form.addEventListener("submit", (e) => {
    e.preventDefault()
    const u = document.getElementById("login-username").value.trim()
    const p = document.getElementById("login-password").value
    if (validateLogin(u, p)) {
      sessionStorage.setItem("authenticated", "true")
      if (overlay) overlay.classList.remove("active")
      if (overlay) overlay.style.visibility = "hidden"
      loadData()
    } else {
      if (errorEl) errorEl.textContent = "Login ou senha incorretos."
      if (card) {
        card.classList.remove("shake")
        void card.offsetWidth
        card.classList.add("shake")
      }
    }
  })
}
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  function formatCurrency(v) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v)
  }

  // ========== MODAL ==========
  function openModal(type = "income") {
    const modal = document.getElementById("modal")
    const title = document.getElementById("modal-title")
    const typeInput = document.getElementById("cat-type")
    const dueDateGroup = document.getElementById("due-date-group")
    const installmentArea = document.getElementById("installment-area")

    typeInput.value = type
    title.textContent = "➕ NOVA RECEITA"
    dueDateGroup.style.display = "none"
    installmentArea.style.display = "none"

    modal.classList.add("active")
    document.getElementById("cat-name").focus()
  }

  function closeModal() {
    document.getElementById("modal").classList.remove("active")
    document.getElementById("category-form").reset()
    document.getElementById("due-date-group").style.display = "none"
    document.getElementById("installment-area").style.display = "none"
    document.getElementById("interest-rate-group").style.display = "none"
  }

  // Monitorar tipo de juros
  document.addEventListener('change', function(e) {
    if (e.target && e.target.id === 'cat-interest-type') {
      const rateGroup = document.getElementById("interest-rate-group")
      rateGroup.style.display = e.target.value === "monthly" ? "block" : "none"
    }
  })

  // Minimizar/Maximizar seções
  function toggleMinimize(btn) {
    const card = btn.closest(".glass-card")
    card.classList.toggle("minimized")
    btn.querySelector(".minimize-icon").textContent = card.classList.contains("minimized") ? "+" : "−"
  }

  // ========== CATEGORIAS ==========
  function addCategory(e) {
    e.preventDefault()
    const name = document.getElementById("cat-name").value.trim()
    const valueInput = document.getElementById("cat-value")
    const mode = document.getElementById("cat-mode").value
    const payment = document.getElementById("cat-payment").value

    const value = mode === "unit" ? parseFloat(valueInput.value) : 0
    
    if (!name || (mode === "unit" && (isNaN(value) || value <= 0))) {
      alert("Preencha todos os campos corretamente.")
      return
    }

    let finalValue = value

    initMonth(appData.period)
    appData.months[appData.period].categories.push({ 
      id: generateId(), 
      name, 
      value: finalValue, 
      type: "income", 
      mode, 
      payment, 
      originalValue: value
    })
    
    saveData()
    closeModal()
    render()
  }

  function removeCategory(id) {
    if (confirm("Tem certeza que deseja remover esta categoria?")) {
      initMonth(appData.period)
      appData.months[appData.period].categories = appData.months[appData.period].categories.filter((c) => c.id !== id)
      delete appData.months[appData.period].data[id]
      saveData()
      render()
    }
  }

  function renderCategories() {
    const container = document.getElementById("categories-container")
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    if (!categories.length) {
      container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <p>Nenhuma categoria cadastrada.</p>
            </div>
        `
      return
    }

    container.innerHTML = `
        <div class="categories-grid">
            ${categories
        .map(
          (cat) => `
                <div class="category-card ${cat.type}">
                    <div class="category-header">
                        <div>
                            <div class="category-name">${cat.name}</div>
                            ${cat.mode === "unit"
              ? `<div class="category-value ${cat.type}">
                                + ${formatCurrency(cat.value)}
                            </div>`
              : `<div class="category-value ${cat.type}">Valor variável</div>`}
                            <span class="category-badge ${cat.type}">
                                ${cat.type === "income" ? "📈 Receita" : "📉 Despesa"}
                            </span>
                            <span class="category-badge ${cat.payment}">
                                ${cat.payment === 'pix' ? "📱 PIX" : cat.payment === 'card' ? "💳 Cartão" : "💵 Dinheiro"}
                            </span>
                        </div>
                        <button class="delete-btn" onclick="removeCategory('${cat.id}')" data-tooltip="Remover">
                            🗑️
                        </button>
                    </div>
                </div>
            `,
        )
        .join("")}
        </div>
    `
  }

  // ========== PERÍODO ==========
  function setMonth(m) {
    appData.period = m.toString()
    renderMonthButtons()
    saveData()
    render()
  }

  function getLabels() {
    const monthIndex = Number.parseInt(appData.period)
    const year = selectedYear
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
    const labels = []
    for (let d = 1; d <= daysInMonth; d++) {
      labels.push(`${d.toString().padStart(2, "0")}/${(monthIndex + 1).toString().padStart(2, "0")}`)
    }
    return labels
  }

  function renderMonthButtons() {
    const container = document.getElementById("month-selector")
    if (!container) return
    container.innerHTML = MONTH_NAMES.map((name, i) => `
        <button class="btn btn-outline ${appData.period === i.toString() ? "active" : ""}" 
                onclick="setMonth(${i})">
            ${name}
        </button>
    `).join("")
  }

  function setYear(y) {
    saveData()
    selectedYear = y
    appData = {
      period: new Date().getMonth().toString(),
      months: {}
    }
    loadData()
    renderYearButtons()
  }

  function renderYearButtons() {
    const container = document.getElementById("year-selector")
    if (!container) return
    const years = []
    for (let y = YEAR_START; y <= YEAR_END; y++) {
      years.push(y)
    }
    container.innerHTML = years
      .map(
        (y) => `
        <button class="btn btn-outline ${y === selectedYear ? "active" : ""}" 
                onclick="setYear(${y})">
            ${y}
        </button>
    `
      )
      .join("")
  }

  // ========== VALORES ==========
  function getValue(cid, i) {
    const month = appData.period
    initMonth(month)
    if (!appData.months[month].data[cid]) appData.months[month].data[cid] = {}
    return appData.months[month].data[cid][i] || 0
  }

  function setValue(cid, i, v) {
    const month = appData.period
    initMonth(month)
    if (!appData.months[month].data[cid]) appData.months[month].data[cid] = {}

    const cat = appData.months[month].categories.find((c) => c.id === cid)
    const parsed = cat?.mode === "variable" ? Number.parseFloat(v) : Number.parseInt(v)
    appData.months[month].data[cid][i] = isNaN(parsed) ? 0 : parsed
    saveData()
    render()
  }

  // ========== CÁLCULOS ==========
  function calcCatTotal(cid) {
    const labels = getLabels()
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    let t = 0
    for (let i = 0; i < labels.length; i++) {
      const base = getValue(cid, i)
      t += cat?.mode === "variable" ? base : base * (cat?.value || 0)
    }
    return t
  }

  function calcPeriodTotals() {
    const labels = getLabels()
    const t = { bruto: [], igor: [], barber: [] }
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    for (let i = 0; i < labels.length; i++) {
      let serviceVal = 0,
        productVal = 0
      categories.forEach((c) => {
        const base = getValue(c.id, i)
        const v = c.mode === "variable" ? base : base * c.value
        if (c.type === "product") {
          productVal += v
        } else {
          serviceVal += v
        }
      })
      t.bruto.push(serviceVal + productVal)
      t.igor.push(serviceVal * 0.5 + productVal)
      t.barber.push(serviceVal * 0.5)
    }
    return t
  }

  function calcGrandTotals() {
    let serviceTotal = 0
    let productTotal = 0
    let pixTotal = 0
    let cardTotal = 0
    let cashTotal = 0
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    categories.forEach((c) => {
      const v = calcCatTotal(c.id)
      if (c.type === "product") {
        productTotal += v
      } else {
        serviceTotal += v
      }

      if (c.payment === "pix") {
        pixTotal += v
      } else if (c.payment === "card") {
        cardTotal += v
      } else if (c.payment === "cash") {
        cashTotal += v
      }
    })
    const igorServiceProfit = serviceTotal * 0.5
    const barberServiceProfit = serviceTotal * 0.5
    return {
      bruto: serviceTotal + productTotal,
      igorProfit: igorServiceProfit + productTotal,
      barberProfit: barberServiceProfit,
      serviceTotal,
      productTotal,
      pixTotal,
      cardTotal,
      cashTotal
    }
  }

  // ========== PLANILHA ==========
  function renderSpreadsheet() {
    const labels = getLabels()
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories
    
    const pixHeader = document.getElementById("pix-header")
    const pixBody = document.getElementById("pix-body")
    const cardHeader = document.getElementById("card-header")
    const cardBody = document.getElementById("card-body")
    const cashHeader = document.getElementById("cash-header")
    const cashBody = document.getElementById("cash-body")
    const productHeader = document.getElementById("product-header")
    const productBody = document.getElementById("product-body")

    if (!pixHeader || !pixBody || !cardHeader || !cardBody) return

    const headerHtml = `
        <tr>
            <th>Categoria</th>
            ${labels.map((l) => `<th>${l}</th>`).join("")}
            <th>Total</th>
        </tr>
    `
    pixHeader.innerHTML = headerHtml
    cardHeader.innerHTML = headerHtml
    if (cashHeader) cashHeader.innerHTML = headerHtml
    if (productHeader) productHeader.innerHTML = headerHtml

    const pixCats = categories.filter(c => c.payment === 'pix' && c.type === 'income')
    const cardCats = categories.filter(c => c.payment === 'card' && c.type === 'income')
    const cashCats = categories.filter(c => c.payment === 'cash' && c.type === 'income')
    const productCats = categories.filter(c => c.type === 'product')

    if (!pixCats.length) {
      pixBody.innerHTML = `<tr><td colspan="${labels.length + 2}" class="empty-state">Nenhuma categoria PIX.</td></tr>`
    } else {
      pixBody.innerHTML = pixCats.map((c) => renderRow(c, labels)).join("")
    }

    if (!cardCats.length) {
      cardBody.innerHTML = `<tr><td colspan="${labels.length + 2}" class="empty-state">Nenhuma categoria Cartão.</td></tr>`
    } else {
      cardBody.innerHTML = cardCats.map((c) => renderRow(c, labels)).join("")
    }

    if (cashBody) {
      if (!cashCats.length) {
        cashBody.innerHTML = `<tr><td colspan="${labels.length + 2}" class="empty-state">Nenhuma categoria Dinheiro.</td></tr>`
      } else {
        cashBody.innerHTML = cashCats.map((c) => renderRow(c, labels)).join("")
      }
    }

    if (productBody) {
      if (!productCats.length) {
        productBody.innerHTML = `<tr><td colspan="${labels.length + 2}" class="empty-state">Nenhuma categoria Produto.</td></tr>`
      } else {
        productBody.innerHTML = productCats.map((c) => renderRow(c, labels)).join("")
      }
    }

    renderSplitReport()
  }

  function renderMonthlyExpenseSpreadsheet() {
    const body = document.getElementById("monthly-expenses-body")
    if (!body) return

    body.innerHTML = MONTH_NAMES.map((name) => {
      return `
        <tr>
          <td>${name}</td>
          <td style="color: var(--destructive); font-weight: bold;">${formatCurrency(0)}</td>
        </tr>
      `
    }).join("")
  }

  function renderRow(c, labels) {
    const t = calcCatTotal(c.id)
    return `
        <tr>
            <td>
                <span class="category-label">
                    <span class="category-label-icon">${c.type === "product" ? "🛍️" : "✂️"}</span>
                    ${c.name}
                </span>
            </td>
            ${labels.map((_, i) => `
                <td>
                    <input 
                        type="number"
                        ${c.mode === "variable" ? 'step="0.01"' : 'step="1"'}
                        min="0" 
                        value="${getValue(c.id, i) || ""}" 
                        onchange="setValue('${c.id}', ${i}, this.value)" 
                        placeholder="0"
                    >
                </td>
            `).join("")}
            <td class="total-cell income">${formatCurrency(t)}</td>
        </tr>
    `
  }

  function renderSplitReport() {
    const container = document.getElementById("split-report-container")
    const t = calcGrandTotals()
    
    container.innerHTML = `
      <div class="split-report">
        <div class="report-item">
          <span>Serviços Realizados (Bruto):</span>
          <strong>${formatCurrency(t.serviceTotal)}</strong>
        </div>
        <div class="report-item">
          <span>Divisão 50% (Igor):</span>
          <strong>${formatCurrency(t.serviceTotal * 0.5)}</strong>
        </div>
        <div class="report-item">
          <span>Divisão 50% (Barbearia):</span>
          <strong>${formatCurrency(t.serviceTotal * 0.5)}</strong>
        </div>
        <hr style="border: 0.5px solid var(--border); margin: 10px 0;">
        <div class="report-item">
          <span>Venda de Produtos (100% Igor):</span>
          <strong>${formatCurrency(t.productTotal)}</strong>
        </div>
        <hr style="border: 0.5px solid var(--border); margin: 10px 0;">
        <div class="report-item">
          <span>Recebido via PIX:</span>
          <strong style="color: var(--success);">${formatCurrency(t.pixTotal)}</strong>
        </div>
        <div class="report-item">
          <span>Recebido via Cartão:</span>
          <strong style="color: var(--blue);">${formatCurrency(t.cardTotal)}</strong>
        </div>
        <div class="report-total">
          <span>💰 TOTAL FINAL IGOR:</span>
          <strong style="color: var(--green);">${formatCurrency(t.igorProfit)}</strong>
        </div>
      </div>
    `
  }

  // ========== ANIMAÇÃO DE VALORES ==========
  function animateValue(element, start, end, duration) {
    const startTime = performance.now()
    const update = (currentTime) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      const easeOut = 1 - Math.pow(1 - progress, 3)
      const current = start + (end - start) * easeOut
      element.textContent = formatCurrency(current)
      if (progress < 1) requestAnimationFrame(update)
    }
    requestAnimationFrame(update)
  }

  function renderStats() {
    const t = calcGrandTotals()

    const incomeEl = document.getElementById("total-income")
    const pixEl = document.getElementById("total-pix")
    const cardEl = document.getElementById("total-card")
    const igorProfitEl = document.getElementById("igor-profit")
    const barberProfitEl = document.getElementById("barber-profit")

    animateValue(incomeEl, 0, t.bruto, 800)
    animateValue(pixEl, 0, t.pixTotal, 800)
    animateValue(cardEl, 0, t.cardTotal, 800)
    animateValue(igorProfitEl, 0, t.igorProfit, 800)
    animateValue(barberProfitEl, 0, t.barberProfit, 800)
  }

  // ========== GRÁFICOS ==========
  function renderCharts() {
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories
    const ic = categories

    if (incomeChart) incomeChart.destroy()
    if (paymentChart) paymentChart.destroy()
    if (lineChart) lineChart.destroy()
    if (monthlyLineChart) monthlyLineChart.destroy()

    const incomeData = ic.map((c) => calcCatTotal(c.id))
    const t = calcGrandTotals()

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#fafafa",
            padding: 20,
            font: { size: 12, family: "Inter" },
          },
        },
      },
      animation: {
        animateScale: true,
        animateRotate: true,
        duration: 600,
        easing: "easeOutCubic",
      },
    }

    if (incomeData.some((v) => v > 0)) {
      const activeCategories = ic.filter((_, i) => incomeData[i] > 0)
      const activeData = incomeData.filter((v) => v > 0)

      incomeChart = new window.Chart(document.getElementById("income-pie-chart"), {
        type: "doughnut",
        data: {
          labels: activeCategories.map((c) => c.name),
          datasets: [
            {
              data: activeData,
              backgroundColor: activeCategories.map(c => c.type === 'product' ? 'rgba(59, 130, 246, 0.9)' : 'rgba(34, 197, 94, 0.9)'),
              borderColor: "#0a0a0a",
              borderWidth: 3,
              hoverOffset: 15,
            },
          ],
        },
        options: {
          ...chartOptions,
          cutout: "60%",
        },
      })
    }

    if (t.pixTotal > 0 || t.cardTotal > 0) {
      paymentChart = new window.Chart(document.getElementById("payment-pie-chart"), {
        type: "doughnut",
        data: {
          labels: ["PIX", "Cartão", "Dinheiro"],
          datasets: [
            {
              data: [t.pixTotal, t.cardTotal, t.cashTotal],
              backgroundColor: ["rgba(34, 197, 94, 0.9)", "rgba(59, 130, 246, 0.9)", "rgba(234, 179, 8, 0.9)"],
              borderColor: "#0a0a0a",
              borderWidth: 3,
              hoverOffset: 15,
            },
          ],
        },
        options: {
          ...chartOptions,
          cutout: "60%",
        },
      })
    }

    const labels = getLabels()
    const pt = calcPeriodTotals()

    lineChart = new window.Chart(document.getElementById("line-chart"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Total Bruto",
            data: pt.bruto,
            borderColor: "#a1a1aa",
            backgroundColor: "rgba(161, 161, 170, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 3,
          },
          {
            label: "Lucro Igor",
            data: pt.igor,
            borderColor: "#22c55e",
            backgroundColor: "rgba(34, 197, 94, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointBackgroundColor: "#22c55e",
            pointBorderColor: "#0a0a0a",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
          },
          {
            label: "Lucro Barbearia",
            data: pt.barber,
            borderColor: "#3b82f6",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointBackgroundColor: "#3b82f6",
            pointBorderColor: "#0a0a0a",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
          }
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: {
              color: "#fafafa",
              padding: 20,
              font: { size: 12, family: "Inter" },
              usePointStyle: true,
              pointStyle: "circle",
            },
          },
        },
        scales: {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: { color: "#a1a1aa", font: { family: "Inter" } },
          },
          y: {
            grid: { color: "rgba(255, 255, 255, 0.05)" },
            ticks: {
              color: "#a1a1aa",
              font: { family: "Inter" },
              callback: (value) => formatCurrency(value),
            },
          },
        },
        animation: {
          duration: 1500,
          easing: "easeOutQuart",
        },
        interaction: {
          intersect: false,
          mode: "index",
        },
      },
    })

    const monthsLabels = MONTH_NAMES
    const monthlyBruto = []
    const monthlyIgor = []
    const monthlyBarber = []
    for (let i = 0; i < 12; i++) {
      const key = i.toString()
      let bruto = 0
      let igor = 0
      let barber = 0
      if (appData.months[key]) {
        const cats = appData.months[key].categories
        const data = appData.months[key].data
        const year = selectedYear
        const daysInMonth = new Date(year, i + 1, 0).getDate()
        cats.forEach(c => {
          let total = 0
          for (let d = 0; d < daysInMonth; d++) {
            const val = data[c.id]?.[d] || 0
            if (c.mode === "variable") total += val
            else total += val * (c.value || 0)
          }
          bruto += total
          if (c.type === "service") {
            igor += total * 0.5
            barber += total * 0.5
          } else if (c.type === "product") {
            igor += total
          }
        })
      }
      monthlyBruto.push(bruto)
      monthlyIgor.push(igor)
      monthlyBarber.push(barber)
    }
    const monthlyCanvas = document.getElementById("monthly-line-chart")
    if (monthlyCanvas) {
      monthlyLineChart = new window.Chart(monthlyCanvas, {
        type: "line",
        data: {
          labels: monthsLabels,
          datasets: [
            { label: "Total Bruto (Mensal)", data: monthlyBruto, borderColor: "#a1a1aa", backgroundColor: "rgba(161,161,170,0.1)", fill: true, tension: 0.35, borderWidth: 2 },
            { label: "Lucro Igor (Mensal)", data: monthlyIgor, borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.1)", fill: true, tension: 0.35, borderWidth: 3 },
            { label: "Lucro Barbearia (Mensal)", data: monthlyBarber, borderColor: "#3b82f6", backgroundColor: "rgba(59,130,246,0.1)", fill: true, tension: 0.35, borderWidth: 3 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "top",
              labels: { color: "#fafafa", font: { size: 12, family: "Inter" } }
            }
          },
          scales: {
            x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#a1a1aa", font: { family: "Inter" } } },
            y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#a1a1aa", font: { family: "Inter" }, callback: (v) => formatCurrency(v) } }
          }
        }
      })
    }
  }

  // ========== RENDER PRINCIPAL ==========
  function render() {
    renderYearButtons()
    renderCategories()
    renderMonthButtons()
    renderSpreadsheet()
    renderStats()
    renderCharts()
  }

  // ========== LIMPAR DADOS ==========
  function clearAllData() {
    if (confirm("Tem certeza que deseja limpar TODOS os dados? Esta ação não pode ser desfeita.")) {
      appData = { 
        period: new Date().getMonth().toString(), 
        months: {} 
      }
      initMonth(appData.period)
      saveData()
      render()
    }
  }

  function calcAnnualTotalsForReport() {
    const rows = []
    for (let year = YEAR_START; year <= YEAR_END; year++) {
      const data = year === selectedYear ? appData : loadYearData(year)
      if (!data || !data.months) continue
      let serviceTotal = 0
      let productTotal = 0
      let pixTotal = 0
      let cardTotal = 0
      let cashTotal = 0
      let igorProfit = 0
      let barberProfit = 0
      for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
        const key = monthIndex.toString()
        if (!data.months[key]) continue
        const cats = data.months[key].categories
        const monthData = data.months[key].data
        const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
        cats.forEach((c) => {
          let total = 0
          for (let d = 0; d < daysInMonth; d++) {
            const val = monthData[c.id]?.[d] || 0
            if (c.mode === "variable") {
              total += val
            } else {
              total += val * (c.value || 0)
            }
          }
          if (c.type === "service") {
            serviceTotal += total
            const half = total * 0.5
            igorProfit += half
            barberProfit += half
          } else if (c.type === "product") {
            productTotal += total
            igorProfit += total
          }
          if (c.payment === "pix") pixTotal += total
          else if (c.payment === "card") cardTotal += total
          else if (c.payment === "cash") cashTotal += total
        })
      }
      const bruto = serviceTotal + productTotal
      if (bruto === 0 && pixTotal === 0 && cardTotal === 0 && cashTotal === 0) continue
      rows.push([
        String(year),
        formatCurrency(serviceTotal),
        formatCurrency(productTotal),
        formatCurrency(bruto),
        formatCurrency(igorProfit),
        formatCurrency(barberProfit)
      ])
    }
    return rows
  }

  // ========== EXPORTAR PDF ==========
  function getPrintableChartImage(chart) {
    if (!chart) return null

    // Salvar estado original para restaurar depois
    const originalConfig = {
      legendColor: chart.options.plugins.legend.labels.color,
      legendFont: { ...chart.options.plugins.legend.labels.font },
    }

    // Configurações específicas de eixos para gráficos de linha
    let originalX = null, originalY = null
    if (chart.config.type === "line" && chart.options.scales) {
      if (chart.options.scales.x) {
        originalX = {
          color: chart.options.scales.x.ticks.color,
          font: { ...chart.options.scales.x.ticks.font },
          gridColor: chart.options.scales.x.grid.color
        }
      }
      if (chart.options.scales.y) {
        originalY = {
          color: chart.options.scales.y.ticks.color,
          font: { ...chart.options.scales.y.ticks.font },
          gridColor: chart.options.scales.y.grid.color
        }
      }
    }

    // APLICAR ESTILO DE IMPRESSÃO (Tudo Preto e Fontes Maiores)
    chart.options.plugins.legend.labels.color = "#000000"
    chart.options.plugins.legend.labels.font = { size: 14, family: "Inter", weight: "bold" }

    if (chart.config.type === "line" && chart.options.scales) {
      if (chart.options.scales.x) {
        chart.options.scales.x.ticks.color = "#000000"
        chart.options.scales.x.ticks.font = { size: 12, family: "Inter" }
        chart.options.scales.x.grid.color = "rgba(0, 0, 0, 0.15)"
      }
      if (chart.options.scales.y) {
        chart.options.scales.y.ticks.color = "#000000"
        chart.options.scales.y.ticks.font = { size: 12, family: "Inter" }
        chart.options.scales.y.grid.color = "rgba(0, 0, 0, 0.15)"
      }
    }

    // Forçar atualização do gráfico com as novas cores
    chart.update("none")

    // Criar um canvas temporário para garantir o fundo branco
    const canvas = chart.canvas
    const tempCanvas = document.createElement("canvas")
    tempCanvas.width = canvas.width
    tempCanvas.height = canvas.height
    const tempCtx = tempCanvas.getContext("2d")

    // Preencher fundo branco
    tempCtx.fillStyle = "#ffffff"
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height)
    
    // Desenhar o gráfico por cima do fundo branco
    tempCtx.drawImage(canvas, 0, 0)

    const imgData = tempCanvas.toDataURL("image/png", 1.0)

    // RESTAURAR ESTADO ORIGINAL (Modo Escuro)
    chart.options.plugins.legend.labels.color = originalConfig.legendColor
    chart.options.plugins.legend.labels.font = originalConfig.legendFont

    if (originalX && chart.options.scales.x) {
      chart.options.scales.x.ticks.color = originalX.color
      chart.options.scales.x.ticks.font = originalX.font
      chart.options.scales.x.grid.color = originalX.gridColor
    }
    if (originalY && chart.options.scales.y) {
      chart.options.scales.y.ticks.color = originalY.color
      chart.options.scales.y.ticks.font = originalY.font
      chart.options.scales.y.grid.color = originalY.gridColor
    }

    chart.update("none")

    return imgData
  }

  function exportPDF() {
    const { jsPDF } = window.jspdf
    const doc = new jsPDF("p", "mm", "a4")
    const labels = getLabels().map(l => 
      l.replace("Terça", "Terca")
       .replace("Sábado", "Sabado")
    )

    // Título do Relatório - SEMPRE PRETO
    doc.setFontSize(22)
    doc.setTextColor(0, 0, 0) 
    doc.text("RELATORIO FINANCEIRO - BARBEARIA GABRIEL (IGOR)", 105, 20, { align: "center" })
    
    doc.setFontSize(11)
    doc.setTextColor(50, 50, 50)
    doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-BR")} as ${new Date().toLocaleTimeString("pt-BR")}`, 105, 28, { align: "center" })

    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    if (categories.length) {
      const sheetHead = ["Categoria", ...labels, "Total"]
      
      const pixCats = categories.filter(c => c.payment === 'pix' && c.type === 'income')
      const cardCats = categories.filter(c => c.payment === 'card' && c.type === 'income')
      const cashCats = categories.filter(c => c.payment === 'cash' && c.type === 'income')
      const productCats = categories.filter(c => c.type === 'product')

      const generateTableBody = (cats) => {
        return cats.map((c) => {
          const rowVals = labels.map((_, i) => {
            const base = getValue(c.id, i)
            const v = c.mode === "variable" ? base : base * c.value
            return formatCurrency(v)
          })
          const total = calcCatTotal(c.id)
          const prefix = c.type === 'product' ? '🛍️ ' : c.type === 'expense' ? '➖ ' : '✂️ '
          return [prefix + c.name, ...rowVals, formatCurrency(total)]
        })
      }

      let currentY = 40

      if (pixCats.length) {
        doc.setFontSize(14)
        doc.text("PLANILHA PIX", 14, currentY)
        doc.autoTable({
          head: [sheetHead],
          body: generateTableBody(pixCats),
          startY: currentY + 5,
          theme: "grid",
          headStyles: { fillColor: [34, 197, 94], textColor: [255, 255, 255] },
          styles: { fontSize: 7 },
        })
        currentY = doc.lastAutoTable.finalY + 10
      }

      if (cardCats.length) {
        doc.setFontSize(14)
        doc.text("PLANILHA CARTÃO", 14, currentY)
        doc.autoTable({
          head: [sheetHead],
          body: generateTableBody(cardCats),
          startY: currentY + 5,
          theme: "grid",
          headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255] },
          styles: { fontSize: 7 },
        })
        currentY = doc.lastAutoTable.finalY + 10
      }

      if (cashCats.length) {
        doc.setFontSize(14)
        doc.text("PLANILHA DINHEIRO", 14, currentY)
        doc.autoTable({
          head: [sheetHead],
          body: generateTableBody(cashCats),
          startY: currentY + 5,
          theme: "grid",
          headStyles: { fillColor: [234, 179, 8], textColor: [255, 255, 255] },
          styles: { fontSize: 7 },
        })
        currentY = doc.lastAutoTable.finalY + 10
      }

      if (productCats.length) {
        doc.setFontSize(14)
        doc.text("PLANILHA PRODUTOS", 14, currentY)
        doc.autoTable({
          head: [sheetHead],
          body: generateTableBody(productCats),
          startY: currentY + 5,
          theme: "grid",
          headStyles: { fillColor: [156, 39, 176], textColor: [255, 255, 255] }, // Purple for products
          styles: { fontSize: 7 },
        })
        currentY = doc.lastAutoTable.finalY + 10
      }


      const t = calcGrandTotals()
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      doc.setFontSize(12)
      doc.text("RESUMO FINANCEIRO (IGOR - 50/50)", 14, currentY)
      doc.autoTable({
        body: [
          ["Total Servicos", formatCurrency(t.serviceTotal)],
          ["Total Produtos", formatCurrency(t.productTotal)],
          ["Total via PIX", formatCurrency(t.pixTotal)],
          ["Total via Cartao", formatCurrency(t.cardTotal)],
          ["Total via Dinheiro", formatCurrency(t.cashTotal)],
          ["LUCRO IGOR (Final)", formatCurrency(t.igorProfit)],
          ["LUCRO BARBEARIA", formatCurrency(t.barberProfit)]
        ],
        startY: currentY + 5,
        theme: "plain",
        styles: { fontSize: 10, fontStyle: "bold" }
      })

      const annualRows = calcAnnualTotalsForReport()
      if (annualRows.length) {
        let annualY = doc.lastAutoTable.finalY + 10
        if (annualY > 240) { doc.addPage(); annualY = 20 }
        doc.setFontSize(12)
        doc.text("Evolução Financeira Anual (Igor)", 14, annualY)
        doc.autoTable({
          head: [["Ano", "Serviços", "Produtos", "Bruto", "Lucro Igor", "Lucro Barbearia"]],
          body: annualRows,
          startY: annualY + 5,
          theme: "grid",
          styles: { fontSize: 9 }
        })
      }
    }

    // GRÁFICOS EM NOVA PÁGINA
    doc.addPage()
    doc.setFontSize(18)
    doc.setTextColor(0, 0, 0)
    doc.text("ANALISE GRAFICA", 105, 20, { align: "center" })

    // EVOLUÇÃO FINANCEIRA
    doc.setFontSize(13)
    doc.text("Evolucao Financeira (Igor vs Barbearia)", 14, 35)
    const imgLine = getPrintableChartImage(lineChart)
    if (imgLine) {
      doc.addImage(imgLine, "PNG", 10, 40, 190, 85)
    }

    // EVOLUÇÃO MENSAL
    doc.text("Evolucao Financeira Mensal (12 meses)", 14, 135)
    const imgMonthly = getPrintableChartImage(monthlyLineChart)
    if (imgMonthly) {
      doc.addImage(imgMonthly, "PNG", 10, 140, 190, 85)
    }

    // NOVA PÁGINA PARA PIZZAS E FORMAS DE PAGAMENTO
    doc.addPage()
    doc.setFontSize(16)
    doc.text("DISTRIBUICOES E FORMAS DE PAGAMENTO", 105, 20, { align: "center" })

    // DISTRIBUIÇÃO DE RECEITAS
    doc.setFontSize(13)
    doc.text("Distribuicao de Receitas", 14, 35)
    const imgInc = getPrintableChartImage(incomeChart)
    if (imgInc) {
      doc.addImage(imgInc, "PNG", 14, 40, 85, 85)
    }

    // FORMAS DE PAGAMENTO
    doc.text("Formas de Pagamento", 110, 35)
    const imgPay = getPrintableChartImage(paymentChart)
    if (imgPay) {
      doc.addImage(imgPay, "PNG", 110, 40, 85, 85)
    }

    doc.save("barbearia-igor-relatorio.pdf")
  }

  // ========== INICIALIZAÇÃO ==========
  document.addEventListener("DOMContentLoaded", () => {
    const helpOv = document.getElementById("help-overlay")
    if (helpOv) helpOv.addEventListener("click", (e) => { if (e.target.id === "help-overlay") closeHelp() })
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeHelp() })
    const modeSelect = document.getElementById("cat-mode")
    const valueInput = document.getElementById("cat-value")
    const toggleValueVisibility = () => {
      const isUnit = modeSelect.value === "unit"
      valueInput.required = isUnit
      valueInput.parentElement.style.display = isUnit ? "" : "none"
    }
    if (modeSelect && valueInput) {
      modeSelect.addEventListener("change", toggleValueVisibility)
      toggleValueVisibility()
    }
    bindLoginForm()
    simulateLoadingAndStart()
  })
  window.addEventListener("beforeunload", () => saveData())
