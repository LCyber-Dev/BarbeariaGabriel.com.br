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
    ctx.fillStyle = `rgba(212, 175, 55, ${pulseOpacity})`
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
        ctx.strokeStyle = `rgba(212, 175, 55, ${0.08 * (1 - distance / 90)})`
        ctx.lineWidth = 0.4
        ctx.stroke()
      }
    })
  })

  requestAnimationFrame(drawParticles)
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

function initMonth(m) {
  if (!appData.months[m]) {
    appData.months[m] = { categories: [], data: {} }
  }
}

function getStorageKeyForYear(year) {
  return `barbearia-data-gabriel-${year}`
}

function getStorageKey() {
  return getStorageKeyForYear(selectedYear)
}

let incomeChart = null,
  expenseChart = null,
  paymentChart = null,
  lineChart = null,
  monthlyLineChart = null

function loadData() {
  const saved = localStorage.getItem(getStorageKey()) || localStorage.getItem("barbearia-data-gabriel")
  if (saved) {
    const parsed = JSON.parse(saved)
    // Migração de dados antigos para a nova estrutura se precisar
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
const HELP_CONTENT = {
  categorias: {
    title: "Categorias e Serviços",
    html:
      "<p>Cadastre receitas e despesas para organizar suas entradas e saídas.</p>" +
      "<ul><li>Receita: clique em ➕ Receita para adicionar serviços/produtos.</li>" +
      "<li>Despesa: clique em ➖ Despesa para contas fixas/variáveis.</li>" +
      "<li>Modelo: Fixo/Unitário usa valor direto; Variável usa a tabela para preencher.</li>" +
      "<li>Pagamento (apenas para receitas): escolha PIX, Cartão ou Dinheiro.</li>" +
      "<li>Há parcelas?: marque para informar quantidade e juros; se desmarcado, não precisa preencher.</li>" +
      "<li>Despesa fixa com tempo: defina duração e unidade (meses/dias) para lançar automaticamente.</li></ul>"
  },
  selecao_mes: {
    title: "Seleção de Mês",
    html:
      "<p>Todos os dados ficam salvos por mês. Escolha um mês para ver/editar.</p>" +
      "<ul><li>Mudando o mês, você vê os dados daquele período.</li>" +
      "<li>Ao criar algo, é salvo no mês atual.</li></ul>"
  },
  planilha_pix: {
    title: "Planilha PIX",
    html:
      "<p>Preencha quantidades/valores das receitas pagas via PIX.</p>" +
      "<ul><li>Linhas são categorias cadastradas como receita/PIX.</li>" +
      "<li>Preencha colunas do período; o total aparece à direita.</li></ul>"
  },
  planilha_cartao: {
    title: "Planilha Cartão",
    html:
      "<p>Registre as receitas recebidas por Cartão.</p>" +
      "<ul><li>Use a tabela para informar quantidades/valores.</li>" +
      "<li>Totais atualizam automaticamente.</li></ul>"
  },
  planilha_dinheiro: {
    title: "Planilha Dinheiro",
    html:
      "<p>Controle receitas pagas em dinheiro.</p>" +
      "<ul><li>Mesma dinâmica das outras planilhas.</li></ul>"
  },
  planilha_despesas: {
    title: "Planilha Despesas",
    html:
      "<p>Visão das despesas do mês.</p>" +
      "<ul><li>Despesas cadastradas aparecem aqui.</li>" +
      "<li>Se tiver parcelas/juros, o total já considera.</li></ul>"
  },
  resumo_despesas: {
    title: "Resumo de Despesas Mensais",
    html:
      "<p>Comparativo dos meses com o total de despesas.</p>" +
      "<ul><li>Ajuda a enxergar evolução dos gastos.</li></ul>"
  },
  relatorio_mov: {
    title: "Relatório de Movimentações",
    html:
      "<p>Resumo das entradas e saídas do mês.</p>" +
      "<ul><li>Mostra totais por pagamento e saldo líquido.</li></ul>"
  },
  graficos: {
    title: "Gráficos e Análises",
    html:
      "<p>Visualize distribuição, evolução diária e evolução mensal.</p>" +
      "<ul><li>Distribuição: receitas e despesas por categoria.</li>" +
      "<li>Evolução financeira: linha por dias do mês selecionado.</li>" +
      "<li>Evolução mensal: comparação de receitas, despesas e lucro nos 12 meses.</li></ul>"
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
    const hasInst = document.getElementById("cat-has-installments")
    const instFields = document.getElementById("installment-fields")
    const fixedContract = document.getElementById("cat-fixed-contract")
    const paymentGroup = document.getElementById("payment-group")

    typeInput.value = type
    title.textContent = type === "income" ? "➕ NOVA RECEITA" : "➖ NOVA DESPESA"
    
    if (type === "expense") {
      dueDateGroup.style.display = "block"
      installmentArea.style.display = "block"
      if (hasInst) {
        hasInst.checked = false
      }
      if (instFields) {
        instFields.style.display = "none"
      }
      if (fixedContract) {
        fixedContract.checked = false
      }
      if (paymentGroup) paymentGroup.style.display = "none"
    } else {
      dueDateGroup.style.display = "none"
      installmentArea.style.display = "none"
      if (paymentGroup) paymentGroup.style.display = ""
    }

    modal.classList.add("active")
    document.getElementById("cat-name").focus()
  }

  function closeModal() {
    document.getElementById("modal").classList.remove("active")
    document.getElementById("category-form").reset()
    document.getElementById("due-date-group").style.display = "none"
    document.getElementById("installment-area").style.display = "none"
    document.getElementById("interest-rate-group").style.display = "none"
    const instFields = document.getElementById("installment-fields")
    if (instFields) instFields.style.display = "none"
  }

  // Monitorar tipo de juros
  document.getElementById("cat-interest-type").addEventListener("change", function(e) {
    const rateGroup = document.getElementById("interest-rate-group")
    rateGroup.style.display = e.target.value === "monthly" ? "block" : "none"
  })

  const hasInstCheckbox = document.getElementById("cat-has-installments")
  if (hasInstCheckbox) {
    hasInstCheckbox.addEventListener("change", function(e) {
      const fields = document.getElementById("installment-fields")
      if (fields) fields.style.display = e.target.checked ? "block" : "none"
    })
  }

  // Minimizar/Maximizar seções
  function toggleMinimize(btn) {
    const card = btn.closest(".glass-card")
    card.classList.toggle("minimized")
    btn.querySelector(".minimize-icon").textContent = card.classList.contains("minimized") ? "+" : "−"
  }

  // Fechar modal clicando fora
  document.getElementById("modal").addEventListener("click", (e) => {
    if (e.target.id === "modal") closeModal()
  })

  // Fechar modal com ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal()
  })

  // ========== CATEGORIAS ==========
  function addCategory(e) {
    e.preventDefault()
    const name = document.getElementById("cat-name").value.trim()
    const valueInput = document.getElementById("cat-value")
    const mode = document.getElementById("cat-mode").value
    const type = document.getElementById("cat-type").value
    const payment = document.getElementById("cat-payment").value
    const dueDay = document.getElementById("cat-due-day").value
    
    // Novos campos de parcelamento
    const hasInstallments = document.getElementById("cat-has-installments").checked
    let installments = 1
    let interestType = "none"
    let interestRate = 0
    if (hasInstallments) {
      installments = parseInt(document.getElementById("cat-installments").value) || 1
      interestType = document.getElementById("cat-interest-type").value
      interestRate = parseFloat(document.getElementById("cat-interest-rate").value) || 0
    }

    const fixedContract = document.getElementById("cat-fixed-contract").checked
    const contractDurationRaw = document.getElementById("cat-contract-duration").value
    const contractUnit = document.getElementById("cat-contract-unit").value
    const contractDuration = parseInt(contractDurationRaw) || 0

    const value = mode === "unit" ? parseFloat(valueInput.value) : 0
    
    if (!name || (mode === "unit" && (isNaN(value) || value <= 0))) {
      alert("Preencha todos os campos corretamente.")
      return
    }

    let finalValue = value
    if (type === "expense" && hasInstallments && installments > 1 && interestType === "monthly" && interestRate > 0) {
      finalValue = value * (1 + (interestRate / 100 * installments))
    }

    initMonth(appData.period)
    const newCat = { 
      id: generateId(), 
      name, 
      value: finalValue, 
      type, 
      mode, 
      payment, 
      dueDay,
      installments,
      interestType,
      interestRate,
      originalValue: value,
      hasInstallments,
      fixedContract,
      contractDuration: contractDuration > 0 ? contractDuration : null,
      contractUnit: contractUnit || null
    }
    appData.months[appData.period].categories.push(newCat)
    
    saveData()
    closeModal()
    if (type === "expense" && mode === "unit" && dueDay && hasInstallments && installments > 0) {
      scheduleInstallments(newCat.id, parseInt(appData.period))
    }
    if (type === "expense" && mode === "unit" && fixedContract && contractDuration > 0 && contractUnit) {
      applyFixedContract(newCat.id)
    }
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
  function toggleInstallmentPanel(cid) {
    const panel = document.getElementById(`inst-panel-${cid}`)
    if (!panel) return
    panel.style.display = panel.style.display === "block" ? "none" : "block"
  }
  function applyInstallments(cid) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    const countEl = document.getElementById(`inst-count-${cid}`)
    const typeEl = document.getElementById(`inst-type-${cid}`)
    const rateEl = document.getElementById(`inst-rate-${cid}`)
    const startEl = document.getElementById(`inst-start-${cid}`)
    const count = Math.max(1, parseInt(countEl?.value || "1"))
    const type = typeEl?.value || "none"
    const rate = parseFloat(rateEl?.value || "0")
    const startMonth = startEl ? parseInt(startEl.value) : parseInt(appData.period)
    cat.installments = count
    cat.interestType = type
    cat.interestRate = isNaN(rate) ? 0 : rate
    if (cat.type === "expense" && cat.mode === "unit") {
      const base = cat.originalValue || cat.value || 0
      let finalValue = base
      if (count > 1 && type === "monthly" && cat.interestRate > 0) {
        finalValue = base * (1 + (cat.interestRate / 100 * count))
      } else {
        finalValue = base
      }
      cat.value = finalValue
    }
    saveData()
    if (cat.type === "expense" && cat.mode === "unit" && cat.dueDay) {
      scheduleInstallments(cid, startMonth)
    }
    render()
  }
  function clearInstallments(cid) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    cat.installments = 1
    cat.interestType = "none"
    cat.interestRate = 0
    if (cat.type === "expense" && cat.mode === "unit") {
      const base = cat.originalValue || cat.value || 0
      cat.value = base
    }
    saveData()
    render()
  }
  function quickToggleInstallments(cid, enabled) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    if (enabled) {
      cat.installments = cat.installments && cat.installments > 1 ? cat.installments : 2
      cat.interestType = cat.interestType || "none"
      cat.interestRate = cat.interestRate || 0
      saveData()
      if (cat.type === "expense" && cat.mode === "unit" && cat.dueDay) {
        scheduleInstallments(cid, parseInt(appData.period))
      }
    } else {
      clearInstallments(cid)
    }
    render()
  }

  function loadYearData(year) {
    const saved = localStorage.getItem(getStorageKeyForYear(year)) || localStorage.getItem("barbearia-data-gabriel")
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

  function scheduleInstallments(cid, startMonth) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat || !cat.dueDay || !(cat.installments > 0)) return
    const installments = cat.installments
    const dueDayIdx = Math.max(0, Math.min(30, (parseInt(cat.dueDay) || 1) - 1))
    const yearDataCache = {}
    const getYearData = (year) => {
      if (year === selectedYear) return appData
      if (!yearDataCache[year]) {
        yearDataCache[year] = loadYearData(year)
      }
      return yearDataCache[year]
    }
    const ensureCategoryInMonthForYear = (year, monthKey) => {
      const data = getYearData(year)
      if (!data.months[monthKey]) {
        data.months[monthKey] = { categories: [], data: {} }
      }
      const exists = data.months[monthKey].categories.some((c) => c.id === cid)
      if (!exists) {
        data.months[monthKey].categories.push({ ...cat })
      }
      if (!data.months[monthKey].data[cid]) data.months[monthKey].data[cid] = {}
    }
    for (let k = 0; k < installments; k++) {
      const totalIndex = parseInt(startMonth) + k
      const yearOffset = Math.floor(totalIndex / 12)
      const targetYear = selectedYear + yearOffset
      if (targetYear < YEAR_START || targetYear > YEAR_END) continue
      const monthIndex = totalIndex % 12
      const mk = monthIndex.toString()
      ensureCategoryInMonthForYear(targetYear, mk)
      const data = getYearData(targetYear)
      const isVariable = cat.mode === "variable"
      if (isVariable) {
        const perInstallment = cat.installments && cat.installments > 1 ? (cat.value || 0) / cat.installments : (cat.value || 0)
        data.months[mk].data[cid][dueDayIdx] = perInstallment
      } else {
        data.months[mk].data[cid][dueDayIdx] = 1
      }
    }
    Object.keys(yearDataCache).forEach((y) => {
      const year = parseInt(y)
      if (year !== selectedYear) {
        saveYearData(year, yearDataCache[y])
      }
    })
    saveData()
  }

  function applyFixedContract(cid) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat || !cat.fixedContract || !cat.contractDuration || !cat.contractUnit) return
    const startMonth = parseInt(appData.period)
    const duration = parseInt(cat.contractDuration)
    if (!(duration > 0)) return
    if (cat.contractUnit === "months") {
      if (!cat.dueDay) return
      const dueDayIdx = Math.max(0, Math.min(30, (parseInt(cat.dueDay) || 1) - 1))
      const yearDataCache = {}
      const getYearData = (year) => {
        if (year === selectedYear) return appData
        if (!yearDataCache[year]) {
          yearDataCache[year] = loadYearData(year)
        }
        return yearDataCache[year]
      }
      const ensureCategoryInMonthForYear = (year, monthKey) => {
        const data = getYearData(year)
        if (!data.months[monthKey]) {
          data.months[monthKey] = { categories: [], data: {} }
        }
        const exists = data.months[monthKey].categories.some((c) => c.id === cid)
        if (!exists) data.months[monthKey].categories.push({ ...cat })
        if (!data.months[monthKey].data[cid]) data.months[monthKey].data[cid] = {}
      }
      for (let k = 0; k < duration; k++) {
        const totalIndex = startMonth + k
        const yearOffset = Math.floor(totalIndex / 12)
        const targetYear = selectedYear + yearOffset
        if (targetYear < YEAR_START || targetYear > YEAR_END) continue
        const monthIndex = totalIndex % 12
        const mk = monthIndex.toString()
        ensureCategoryInMonthForYear(targetYear, mk)
        const data = getYearData(targetYear)
        if (data.months[mk].data[cid][dueDayIdx] == null) {
          data.months[mk].data[cid][dueDayIdx] = 1
        }
      }
      Object.keys(yearDataCache).forEach((y) => {
        const year = parseInt(y)
        if (year !== selectedYear) {
          saveYearData(year, yearDataCache[y])
        }
      })
    } else if (cat.contractUnit === "days") {
      const monthIndex = startMonth
      const year = selectedYear
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
      const startDayIdx = Math.max(0, Math.min(daysInMonth - 1, (parseInt(cat.dueDay) || 1) - 1))
      initMonth(appData.period)
      if (!appData.months[appData.period].data[cid]) appData.months[appData.period].data[cid] = {}
      for (let i = 0; i < duration; i++) {
        const d = startDayIdx + i
        if (d >= daysInMonth) break
        appData.months[appData.period].data[cid][d] = 1
      }
    }
    saveData()
    render()
  }

  function toggleFixedContract(cid, enabled) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    cat.fixedContract = enabled
    saveData()
  }

  function setContractDuration(cid, v) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    const n = parseInt(v)
    cat.contractDuration = isNaN(n) || n <= 0 ? null : n
    saveData()
  }

  function setContractUnit(cid, u) {
    initMonth(appData.period)
    const cat = appData.months[appData.period].categories.find((c) => c.id === cid)
    if (!cat) return
    cat.contractUnit = u === "days" || u === "months" ? u : null
    saveData()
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
                                ${cat.type === "income" ? "+" : "-"} ${formatCurrency(cat.value)}
                                ${cat.installments > 1 ? `<small style="display:block;font-size:10px;opacity:0.8;">(${cat.installments}x de ${formatCurrency(cat.value / cat.installments)})</small>` : ''}
                            </div>`
              : `<div class="category-value ${cat.type}">Valor variável</div>`}
                            <span class="category-badge ${cat.type}">
                                ${cat.type === "income" ? "📈 Receita" : "📉 Despesa"}
                            </span>
                            <span class="category-badge ${cat.payment}">
                                ${cat.payment === 'pix' ? "📱 PIX" : cat.payment === 'card' ? "💳 Cartão" : "💵 Dinheiro"}
                            </span>
                            ${cat.dueDay ? `<div class="category-due-date">📅 Dia do Vencimento: ${cat.dueDay}</div>` : ''}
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
      if (!cat) continue
      if (cat.type === "expense") {
        if (cat.mode === "variable") {
          t += base
        } else {
          const perInstallment = cat.installments && cat.installments > 1 ? (cat.value || 0) / cat.installments : (cat.value || 0)
          t += base * perInstallment
        }
      } else {
        t += cat?.mode === "variable" ? base : base * (cat?.value || 0)
      }
    }
    return t
  }

  function calcPeriodTotals() {
    const labels = getLabels()
    const t = { income: [], expense: [] }
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    for (let i = 0; i < labels.length; i++) {
      let inc = 0,
        exp = 0
      categories.forEach((c) => {
        const base = getValue(c.id, i)
        if (c.type === "income") {
          const v = c.mode === "variable" ? base : base * c.value
          inc += v
        } else {
          if (c.mode === "variable") {
            exp += base
          } else {
            const perInstallment = c.installments && c.installments > 1 ? (c.value || 0) / c.installments : (c.value || 0)
            exp += base * perInstallment
          }
        }
      })
      t.income.push(inc)
      t.expense.push(exp)
    }
    return t
  }

  function calcGrandTotals() {
    let inc = 0,
      exp = 0,
      pix = 0,
      card = 0,
      cash = 0
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    categories.forEach((c) => {
      const v = calcCatTotal(c.id)
      if (c.type === "income") {
        inc += v
        if (c.payment === "pix") pix += v
        else if (c.payment === "card") card += v
        else if (c.payment === "cash") cash += v
      } else {
        exp += v
      }
    })
    return { income: inc, expense: exp, profit: inc - exp, pix, card, cash }
  }

  function calcAnnualTotalsForReport() {
    const rows = []
    for (let year = YEAR_START; year <= YEAR_END; year++) {
      const data = year === selectedYear ? appData : loadYearData(year)
      if (!data || !data.months) continue
      let income = 0
      let expense = 0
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
              if (c.type === "income") {
                total += val * (c.value || 0)
              } else {
                const perInst = c.installments && c.installments > 1 ? (c.value || 0) / c.installments : (c.value || 0)
                total += val * perInst
              }
            }
          }
          if (c.type === "income") income += total
          else expense += total
        })
      }
      if (income === 0 && expense === 0) continue
      const profit = income - expense
      rows.push([String(year), formatCurrency(income), formatCurrency(expense), formatCurrency(profit)])
    }
    return rows
  }

  // ========== PLANILHA ==========
  function renderSpreadsheet() {
    const labels = getLabels()
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories

    renderTable("pix", labels, (c) => c.payment === "pix" && c.type === "income", categories)
    renderTable("card", labels, (c) => c.payment === "card" && c.type === "income", categories)
    renderTable("cash", labels, (c) => c.payment === "cash" && c.type === "income", categories)
    renderTable("expense", labels, (c) => c.type === "expense", categories)
    renderMonthlyExpenseSpreadsheet()
    renderMovementReport()
  }

  function renderMonthlyExpenseSpreadsheet() {
    const body = document.getElementById("monthly-expenses-body")
    if (!body) return

    body.innerHTML = MONTH_NAMES.map((name, i) => {
      const monthKey = i.toString()
      let totalExpense = 0
      
      if (appData.months[monthKey]) {
        const categories = appData.months[monthKey].categories
        const data = appData.months[monthKey].data
        
        categories.filter(c => c.type === "expense").forEach(c => {
          // Calcular total da categoria no mês específico
          const monthIndex = i
          const year = selectedYear
          const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
          
          for (let d = 0; d < daysInMonth; d++) {
            const val = data[c.id]?.[d] || 0
            if (c.mode === "variable") {
              totalExpense += val
            } else {
              const perInstallment = c.installments && c.installments > 1 ? (c.value || 0) / c.installments : (c.value || 0)
              totalExpense += val * perInstallment
            }
          }
        })
      }

      return `
        <tr>
          <td>${name}</td>
          <td style="color: var(--destructive); font-weight: bold;">${formatCurrency(totalExpense)}</td>
        </tr>
      `
    }).join("")
  }

  function renderTable(type, labels, filterFn, categories) {
    const header = document.getElementById(`${type}-header`)
    const body = document.getElementById(`${type}-body`)
    if (!header || !body) return

    const cats = categories.filter(filterFn)

    if (cats.length === 0) {
      header.innerHTML = ""
      body.innerHTML = `<tr><td colspan="${labels.length + 2}" class="empty-state">Nenhuma categoria encontrada.</td></tr>`
      return
    }

    header.innerHTML = `
        <tr>
            <th>Categoria</th>
            ${labels.map((l) => `<th>${l}</th>`).join("")}
            <th>Total</th>
        </tr>
    `

    body.innerHTML = cats.map((c) => renderRow(c, labels)).join("")
  }

  function renderMovementReport() {
    const container = document.getElementById("movement-report-container")
    const t = calcGrandTotals()

    container.innerHTML = `
      <div class="movement-report">
        <div class="report-item">
          <span>Receitas Totais:</span>
          <strong style="color: var(--success);">${formatCurrency(t.income)}</strong>
        </div>
        <div class="report-item">
          <span>Despesas Totais:</span>
          <strong style="color: var(--destructive);">${formatCurrency(t.expense)}</strong>
        </div>
        <hr style="border: 0.5px solid var(--border); margin: 10px 0;">
        <div class="report-item">
          <span>Movimentação via PIX:</span>
          <strong style="color: var(--success);">${formatCurrency(t.pix)}</strong>
        </div>
        <div class="report-item">
          <span>Movimentação via Cartão:</span>
          <strong style="color: var(--blue);">${formatCurrency(t.card)}</strong>
        </div>
        <div class="report-item">
          <span>Movimentação via Dinheiro:</span>
          <strong style="color: var(--gold);">${formatCurrency(t.cash)}</strong>
        </div>
        <div class="report-total">
          <span>💰 LUCRO LÍQUIDO FINAL:</span>
          <strong style="color: var(--gold);">${formatCurrency(t.profit)}</strong>
        </div>
      </div>
    `
  }

  function renderRow(c, labels) {
    const t = calcCatTotal(c.id)
    return `
        <tr class="row-${c.type}">
            <td>
                <span class="category-label ${c.type}">
                    <span class="category-label-icon">${c.type === "income" ? "➕" : "➖"}</span>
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
            <td class="total-cell ${c.type}">${formatCurrency(t)}</td>
        </tr>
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
    const cashEl = document.getElementById("total-cash")
    const expenseEl = document.getElementById("total-expenses")
    const profitEl = document.getElementById("total-profit")

    animateValue(incomeEl, 0, t.income, 800)
    animateValue(pixEl, 0, t.pix, 800)
    animateValue(cardEl, 0, t.card, 800)
    animateValue(cashEl, 0, t.cash, 800)
    animateValue(expenseEl, 0, t.expense, 800)
    animateValue(profitEl, 0, t.profit, 800)
  }

  // ========== GRÁFICOS ==========
  function renderCharts() {
    initMonth(appData.period)
    const categories = appData.months[appData.period].categories
    const ic = categories.filter((c) => c.type === "income")
    const ec = categories.filter((c) => c.type === "expense")

    if (incomeChart) incomeChart.destroy()
    if (expenseChart) expenseChart.destroy()
    if (paymentChart) paymentChart.destroy()
    if (lineChart) lineChart.destroy()
    if (monthlyLineChart) monthlyLineChart.destroy()

    const t = calcGrandTotals()

    const incomeData = ic.map((c) => calcCatTotal(c.id))
    const expenseData = ec.map((c) => calcCatTotal(c.id))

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
      incomeChart = new window.Chart(document.getElementById("income-pie-chart"), {
        type: "doughnut",
        data: {
          labels: ic.map((c) => c.name),
          datasets: [
            {
              data: incomeData,
              backgroundColor: [
                "rgba(34, 197, 94, 0.9)",
                "rgba(16, 185, 129, 0.9)",
                "rgba(5, 150, 105, 0.9)",
                "rgba(4, 120, 87, 0.9)",
              ],
              borderColor: "#0a0a0a",
              borderWidth: 3,
              hoverOffset: 10,
            },
          ],
        },
        options: {
          ...chartOptions,
          cutout: "60%",
        },
      })
    }

    if (expenseData.some((v) => v > 0)) {
      expenseChart = new window.Chart(document.getElementById("expense-pie-chart"), {
        type: "doughnut",
        data: {
          labels: ec.map((c) => c.name),
          datasets: [
            {
              data: expenseData,
              backgroundColor: [
                "rgba(239, 68, 68, 0.9)",
                "rgba(220, 38, 38, 0.9)",
                "rgba(185, 28, 28, 0.9)",
                "rgba(153, 27, 27, 0.9)",
              ],
              borderColor: "#0a0a0a",
              borderWidth: 3,
              hoverOffset: 10,
            },
          ],
        },
        options: {
          ...chartOptions,
          cutout: "60%",
        },
      })
    }

    // Gráfico de Pagamentos
    if (t.pix > 0 || t.card > 0 || t.cash > 0) {
      paymentChart = new window.Chart(document.getElementById("payment-pie-chart"), {
        type: "doughnut",
        data: {
          labels: ["PIX", "Cartão", "Dinheiro"],
          datasets: [
            {
              data: [t.pix, t.card, t.cash],
              backgroundColor: ["rgba(34, 197, 94, 0.9)", "rgba(59, 130, 246, 0.9)", "rgba(212, 175, 55, 0.9)"],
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
    const profit = pt.income.map((v, i) => v - pt.expense[i])

    lineChart = new window.Chart(document.getElementById("line-chart"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Receitas",
            data: pt.income,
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
            label: "Despesas",
            data: pt.expense,
            borderColor: "#ef4444",
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointBackgroundColor: "#ef4444",
            pointBorderColor: "#0a0a0a",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
          },
          {
            label: "Lucro",
            data: profit,
            borderColor: "#D4AF37",
            backgroundColor: "rgba(212, 175, 55, 0.1)",
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointBackgroundColor: "#D4AF37",
            pointBorderColor: "#0a0a0a",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8,
          },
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
    const monthlyIncome = []
    const monthlyExpense = []
    for (let i = 0; i < 12; i++) {
      const key = i.toString()
      let inc = 0, exp = 0
      if (appData.months[key]) {
        const cats = appData.months[key].categories
        const data = appData.months[key].data
        const year = selectedYear
        const daysInMonth = new Date(year, i + 1, 0).getDate()
        cats.forEach(c => {
          let total = 0
          for (let d = 0; d < daysInMonth; d++) {
            const val = data[c.id]?.[d] || 0
            if (c.mode === "variable") {
              total += val
            } else {
              if (c.type === "income") {
                total += val * (c.value || 0)
              } else {
                const perInst = c.installments && c.installments > 1 ? (c.value || 0) / c.installments : (c.value || 0)
                total += val * perInst
              }
            }
          }
          if (c.type === "income") inc += total
          else exp += total
        })
      }
      monthlyIncome.push(inc)
      monthlyExpense.push(exp)
    }
    const monthlyProfit = monthlyIncome.map((v, idx) => v - monthlyExpense[idx])
    const monthlyCanvas = document.getElementById("monthly-line-chart")
    if (monthlyCanvas) {
      monthlyLineChart = new window.Chart(monthlyCanvas, {
        type: "line",
        data: {
          labels: monthsLabels,
          datasets: [
            { label: "Receitas (Mensal)", data: monthlyIncome, borderColor: "#22c55e", backgroundColor: "rgba(34,197,94,0.1)", fill: true, tension: 0.35, borderWidth: 3 },
            { label: "Despesas (Mensal)", data: monthlyExpense, borderColor: "#ef4444", backgroundColor: "rgba(239,68,68,0.1)", fill: true, tension: 0.35, borderWidth: 3 },
            { label: "Lucro (Mensal)", data: monthlyProfit, borderColor: "#D4AF37", backgroundColor: "rgba(212,175,55,0.1)", fill: true, tension: 0.35, borderWidth: 3 }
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
    doc.setTextColor(0, 0, 0) // Mudado para preto para máxima legibilidade
    doc.text("RELATORIO FINANCEIRO - BARBEARIA GABRIEL", 105, 20, { align: "center" })
    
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
      const expenseCats = categories.filter(c => c.type === 'expense')

      const generateTableBody = (cats) => {
        return cats.map((c) => {
          const rowVals = labels.map((_, i) => {
            const base = getValue(c.id, i)
            const v = c.mode === "variable" ? base : base * c.value
            return formatCurrency(v)
          })
          const total = calcCatTotal(c.id)
          return [c.name, ...rowVals, formatCurrency(total)]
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

      if (expenseCats.length) {
        if (currentY > 200) { doc.addPage(); currentY = 20; }
        doc.setFontSize(14)
        doc.text("PLANILHA DESPESAS", 14, currentY)
        doc.autoTable({
          head: [sheetHead],
          body: generateTableBody(expenseCats),
          startY: currentY + 5,
          theme: "grid",
          headStyles: { fillColor: [239, 68, 68], textColor: [255, 255, 255] },
          styles: { fontSize: 7 },
        })
        currentY = doc.lastAutoTable.finalY + 10
      }

      const gt = calcGrandTotals()
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      doc.setFontSize(12)
      doc.text("RESUMO FINANCEIRO", 14, currentY)
      doc.autoTable({
        body: [
          ["Total Receitas", formatCurrency(gt.income)],
          ["Total Despesas", formatCurrency(gt.expense)],
          ["Movimentação via PIX", formatCurrency(gt.pix)],
          ["Movimentação via Cartão", formatCurrency(gt.card)],
          ["Movimentação via Dinheiro", formatCurrency(gt.cash)],
          ["LUCRO LÍQUIDO", formatCurrency(gt.profit)]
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
        doc.text("Evolução Financeira Anual", 14, annualY)
        doc.autoTable({
          head: [["Ano", "Receitas", "Despesas", "Lucro"]],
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
    doc.text("Evolucao Financeira (Receitas vs Despesas)", 14, 35)
    const imgLine = getPrintableChartImage(lineChart)
    if (imgLine) {
      // Ajuste de proporção para não esticar (190mm de largura, 85mm de altura)
      doc.addImage(imgLine, "PNG", 10, 40, 190, 85)
    }

    // EVOLUÇÃO MENSAL
    doc.text("Evolucao Financeira Mensal (12 meses)", 14, 135)
    const imgMonthly = getPrintableChartImage(monthlyLineChart)
    if (imgMonthly) {
      doc.addImage(imgMonthly, "PNG", 10, 140, 190, 85)
    }

    // NOVA PÁGINA PARA PIZZAS
    doc.addPage()
    doc.setFontSize(16)
    doc.text("DISTRIBUICOES POR CATEGORIA", 105, 20, { align: "center" })

    // DISTRIBUIÇÃO DE RECEITAS
    doc.setFontSize(13)
    doc.text("Distribuicao de Receitas", 14, 35)
    const imgInc = getPrintableChartImage(incomeChart)
    if (imgInc) {
      doc.addImage(imgInc, "PNG", 14, 40, 85, 85)
    }

    // DISTRIBUIÇÃO DE DESPESAS
    doc.text("Distribuicao de Despesas", 110, 35)
    const imgExp = getPrintableChartImage(expenseChart)
    if (imgExp) {
      doc.addImage(imgExp, "PNG", 110, 40, 85, 85)
    }

    // NOVA PÁGINA PARA PAGAMENTOS
    doc.addPage()
    doc.setFontSize(18)
    doc.text("FORMAS DE PAGAMENTO", 105, 20, { align: "center" })
    const imgPay = getPrintableChartImage(paymentChart)
    if (imgPay) {
      doc.addImage(imgPay, "PNG", 57, 30, 95, 95)
    }

    doc.save("barbearia-relatorio.pdf")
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
