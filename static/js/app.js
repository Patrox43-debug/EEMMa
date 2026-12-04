/**
 * EEMM - Aplicación Web Principal
 * Gestión de Equipos Médicos, Chequeos Preventivos con Fotos y Firma
 */

const app = {
  currentUser: null,
  selectedEquipment: null,
  signaturePad: null,
  photoManager: null,
  activeTab: "modulo-selector",
  currentModule: "chequeo",
  debounceTimers: {},

  // Estado para Chequeo por Servicio
  servicioSelectedEquipment: null,
  servicioPhotoManager: null,
  servicioSignaturePad: null,
  selectedServicioClinico: "",
  servicioBatchEquipos: [],
  servicioSessionList: [],
  servicioChecklistValues: {},
  servicioCurrentCategory: null,

  currentHistorialTab: "equipos",
  historialServiciosData: [],

  // Estado para Entrega de Accesorios
  entregaSignaturePad: null,
  entregasData: [],
  entregasInsumosList: [],
  selectedEntregaAccesorio: null,
  entregaItemsList: [],
  entregaCurrentPickerItem: null,
  buscarAccesorioFilter: "all",

  // Estado para Entrega de Equipos
  entregaEquipoSignaturePad: null,
  entregasEquiposData: [],

  // Estado para Perfil de Usuario y Firma Digital
  profileSignaturePad: null,
  profilePendingSignature: null,

  // Estado para Catálogo de Equipos y Ficha Desplegable
  currentEquiposTab: "catalogo",
  equiposCatalogData: [],
  expandedEquiposIds: new Set(),
  equiposAllExpanded: false,

  // Catálogo Oficial de 50 Servicios Clínicos y Unidades Hospitalarias
  serviciosClinicosOficiales: [
    "ABASTECIMIENTO",
    "AISLAMIENTO HOSPITALIZACIÓN",
    "ALIMENTACIÓN / SEDILE",
    "ANATOMIA PATOLÓGICA",
    "ÁREAS COMUNES",
    "BANCO DE SANGRE",
    "BIOLOGÍA MOLECULAR",
    "CAE",
    "CARDIOLOGÍA",
    "CIRUGÍA HOSPITALIZADOS",
    "CUIDADOS PALIATIVOS",
    "DIÁLISIS",
    "EEMM - OPERACIONES",
    "ENDOSCOPIA",
    "ESTERILIZACIÓN",
    "FARMACIA",
    "GINECOLOGÍA Y OBSTETRICIA",
    "HOSPITAL DE DÍA",
    "HOSPITALIZACIÓN DOMICILIARIA",
    "IMAGENOLOGIA",
    "ITS",
    "LABORATORIO",
    "LAVANDERIA",
    "MATERNIDAD HOSPITALIZACIÓN",
    "MEDICINA FÍSICA Y REHABILITACIÓN",
    "MEDICINA HOSPITALIZACIÓN",
    "MÉDICO QUIRÚRGICO HOSPITALIZACIÓN",
    "MORGUE",
    "NEONATOLOGÍA",
    "NEUROLOGÍA",
    "ODONTOLOGÍA",
    "OFTALMOLOGÍA",
    "OIRS",
    "OTORRINO/ AUDIOLOGÍA",
    "PABELLONES",
    "PARTO INTEGRAL SAIP",
    "PEDIATRÍA HOSPITALIZACIÓN",
    "PRE ALTA HCV",
    "SALUD MENTAL",
    "SALUD OCUPACIONAL",
    "SAMU",
    "TRABAJO SOCIAL",
    "TRAUMATOLOGÍA",
    "UCI",
    "URGENCIA ADULTO",
    "URGENCIA GINECO-OBSTETRA",
    "URGENCIA PEDIÁTRICA",
    "UROLOGÍA",
    "UTI",
    "UTI NEO PEDIATRICA"
  ],

  currentCategory: "GENERAL",
  currentChecklistItems: [],
  checklistValues: {},

  inventarioView: "racks",
  selectedEstante: "all",
  inventarioData: [],
  estantesSummary: [],
  estanteMap: {},

  // Estado para Escáner de Código de Barras
  html5QrCodeScanner: null,
  scannerActiveMode: "search",
  scannerCameras: [],
  scannerCurrentCameraIndex: 0,
  scannerTorchActive: false,
  scannerZoomLevel: 1,
  scannerZoomCapabilities: null,

  pautasPorCategoria: {
    "GENERAL": [
      "Chasis / Carcasa", "Ruedas / Frenos", "Cables alimentación", "Interruptores / Fusibles", 
      "Tubos / Mangueras", "Transductores", "Controles / Perillas", "Indicadores / Display", 
      "Señales audibles", "Control remoto / Pedal", "Batería", "Accesorios", 
      "Limpieza exterior", "Limpieza interior", "Lubricación", "Calibración", 
      "Reemplazo partes", "Chequeo fugas", "Revisión presiones", "Vaporizadores"
    ],
    "VENTILACION": [
      "Estado de mangueras de oxígeno/aire", "Válvula exhalatoria", "Celda de O2", 
      "Prueba de fugas de circuito", "Filtros antibacterianos", "Sensores de flujo", 
      "Verificación de alarmas", "Batería interna (autonomía)", "Compresor (si aplica)", 
      "Humidificador", "Limpieza de filtros de aire"
    ],
    "MONITOREO": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera PANI", "Manguito PANI", "Cable SPO2", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Cable ECG", "Estado de Palas", "Estado de Parches"
    ],
    "ASPIRACION": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", 
      "Estado Bateria", "Estado Botones Interruptores", "Accesorios"
    ],
    "LABORATORIO": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera PANI", "Manguito PANI", "Cable SPO2", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Cable ECG", "Estado de Palas", "Estado de Parches"
    ],
    "CALEFACCION": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior"
    ],
    "CARPA": [
      "Recubrimiento", "Limpieza exterior", "Cables alimentación", "Accesorios", 
      "Limpieza interior", "Estado generador", "Mangueras", "Iluminarias", "Capas termicas"
    ],
    "CARROS": [
      "Chasis / Carcasa", "Limpieza exterior",
      "Limpieza interior", "Estado de ruedas", "Estado de frenos", "Lubricación", "Pernos y tuercas"
    ],
    "CHATAS": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas",  
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Estado de sal",
      "Estado de detergente", "Sensores de nivel de Agua", "Estado Ablandador", "Parada de Emergencia"
    ],
    "ECOGRAFO": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Estado de tranductores", "Limpieza de tranductores"
    ],
    "ELECTROVISTURI": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera PANI", "Manguito PANI", "Cable SPO2", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Cable ECG", "Estado de Palas", "Estado de Parches"
    ],
    "ESTERILIZACION": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera PANI", "Manguito PANI", "Cable SPO2", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Cable ECG", "Estado de Palas", "Estado de Parches"
    ],
    "GABINETE": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Señales audibles", "Accesorios", "Limpieza interior"
    ],
    "INCUBADORA": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Cable SPO2", "Señales audibles", "Estado Pantalla/Display",
      "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Estado de sellos", "Estado colochon"
    ],
    "MEDICIONES": [
      "Chasis / Carcasa", "Limpieza exterior", "Estado Pantalla/Display", 
      "Calibración", "Pilas / Baterias"
    ],
    "OPTICA": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera PANI", "Manguito PANI", "Cable SPO2", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios", 
      "Limpieza interior", "Calibración", "Cable ECG", "Estado de Palas", "Estado de Parches"
    ],
    "PRESION": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Manguera ", "Manguitos",
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores", "Accesorios",
      "Calibración"
    ],
    "REFRIGERACION": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Señales audibles", "Estado Pantalla/Display",
      "Estado Botones Interruptores", "Limpieza interior", "Seteo temperaturas"
    ],
    "RX": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Estado Bateria", "Partes moviles", "Estado de ruedas",
      "Señales audibles", "Estado Pantalla/Display",
      "Estado Botones Interruptores", "Accesorios", "Calibración"
    ],
    "SELLADORA": [
      "Chasis / Carcasa", "Limpieza exterior", "Cables alimentación", "Alarmas", 
      "Señales audibles", "Estado Pantalla/Display", "Estado Botones Interruptores",
      "Limpieza interior", "Calibración"
    ],
    "TRASLADORAS": [
      "Chasis / Carcasa", "Limpieza exterior", 
      "Limpieza interior", "Estado de ruedas", "Estado de frenos",
      "Respaldo", "Estado colchon", "Estado Pistones", "Estado manillas", "Estado Barandas",
      "Estado de Bateria", "Controles / Perillas", "Indicadores / Display"
    ]
  },

  init() {
    this.equiposBase = [];
    this.perfilesBase = [];
    this.loadBaseDataOffline();

    this.initTheme();
    this.initOfflineSupport();
    this.renderPlaceholderChecklist();
    this.loadUnidades();

    // Inicializar manejador de fotos y firma (Chequeo General)
    this.photoManager = new PhotoManager("photos-container");
    this.signaturePad = new SignaturePad("signature-canvas");

    // Inicializar manejador de fotos y firma para Chequeo por Servicio (2 fotos por equipo)
    this.servicioPhotoManager = new PhotoManager("servicio-photos-container", 2, [
      "Foto 1: Frontal / General",
      "Foto 2: Placa / Detalle"
    ]);
    this.servicioSignaturePad = new SignaturePad("servicio-signature-canvas");

    // Inicializar manejador de firma para Entrega de Accesorios
    this.entregaSignaturePad = new SignaturePad("entrega-signature-canvas");

    // Inicializar manejador de firma para Entrega de Equipos
    this.entregaEquipoSignaturePad = new SignaturePad("entrega-equipo-signature-canvas");

    // Configurar buscadores con autocompletado
    this.initAutocomplete();
    this.initServicioAutocomplete();
    this.initEntregaEquipoAutocomplete();
    this.renderPlaceholderServicioChecklist();

    // Verificar sesión previa guardada
    const savedUser = localStorage.getItem("eemm_user");
    if (savedUser) {
      try {
        this.setSession(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("eemm_user");
        this.navigate("login");
      }
    } else {
      this.navigate("login");
    }

    // Manejador del botón de tema
    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        this.toggleTheme();
      });
    }

    // Cerrar menú desplegable de usuario al hacer clic fuera o presionar Escape
    document.addEventListener("click", (e) => {
      const wrapper = document.getElementById("user-dropdown-container");
      if (wrapper && wrapper.classList.contains("open") && !wrapper.contains(e.target)) {
        this.closeUserDropdown();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeUserDropdown();
        this.closeChangePasswordModal();
        this.closeNewEquipmentModal();
        this.closeActaEstadoModal();
      }
    });

    this.syncLocalRevisionesServicio();

    // Auto-actualización: inicializar versión y chequear en segundo plano
    if (window.AndroidBridge && typeof window.AndroidBridge.getAppVersionName === "function") {
      try {
        this.currentAppVersion = window.AndroidBridge.getAppVersionName();
      } catch (e) {
        this.currentAppVersion = "1.12.12";
      }
    } else {
      this.currentAppVersion = "1.12.12";
    }

    setTimeout(() => {
      this.checkForUpdates(true);
    }, 3000);
  },

  /* ==========================================================================
     SOPORTE OFFLINE Y SINCRONIZACIÓN AUTOMÁTICA
     ========================================================================== */
  initOfflineSupport() {
    if (!window.OfflineManager) return;

    window.OfflineManager.init();

    // Actualizar badge de red cuando cambie el estado
    window.OfflineManager.onConnectionChange((isOnline) => {
      const badge = document.getElementById("network-status-badge");
      const text = document.getElementById("network-status-text");
      if (badge && text) {
        if (isOnline) {
          badge.className = "network-badge online";
          text.textContent = "En línea";
          badge.title = "Conexión a Internet activa";
          this.syncLocalRevisionesServicio();
        } else {
          badge.className = "network-badge offline";
          text.textContent = "Sin conexión";
          badge.title = "Modo sin conexión: los datos se guardarán localmente";
        }
      }
    });

    // Actualizar contador de pendientes
    window.OfflineManager.onQueueChange((count) => {
      const btnSync = document.getElementById("btn-sync-pending");
      const countEl = document.getElementById("sync-pending-count");
      if (btnSync && countEl) {
        countEl.textContent = count;
        btnSync.style.display = count > 0 ? "inline-flex" : "none";
      }
    });

    // Notificar cuando termine una sincronización automática
    window.OfflineManager.onSyncComplete(({ syncedCount, remainingCount }) => {
      this.showToast(`¡Sincronización completada! Se guardaron ${syncedCount} chequeo(s) en el servidor.`, "success");
      // Si estamos en la pestaña historial o admin, refrescarlos
      if (this.currentTab === "historial") {
        this.loadHistorial();
      } else if (this.currentTab === "admin") {
        this.loadAdminDashboard();
      }
    });
  },

  /* ==========================================================================
     SINCRONIZACIÓN DE REVISIONES GENERALES DE SERVICIO OFFLINE -> ONLINE
     ========================================================================== */
  async syncLocalRevisionesServicio() {
    try {
      const localRevs = JSON.parse(localStorage.getItem("local_revisiones_servicio") || "[]");
      if (!Array.isArray(localRevs) || localRevs.length === 0) return;

      let changed = false;
      for (const rev of localRevs) {
        if (!rev.id_revision) {
          try {
            const res = await fetch("/api/revisiones-servicio", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(rev)
            });
            if (res.ok) {
              const resJson = await res.json();
              if (resJson && resJson.id_revision) {
                rev.id_revision = resJson.id_revision;
                if (resJson.folio) rev.folio = resJson.folio;
                changed = true;
              }
            }
          } catch (e) {
            // Servidor posiblemente desconectado
            break;
          }
        }
      }

      if (changed) {
        localStorage.setItem("local_revisiones_servicio", JSON.stringify(localRevs));
        console.log("Revisiones de servicio locales sincronizadas con el servidor");
      }
    } catch (err) {
      console.warn("Error sincronizando revisiones de servicio offline:", err);
    }
  },

  async manualSync() {
    if (!window.OfflineManager) return;
    if (!window.OfflineManager.isOnline) {
      this.showToast("Aún no tienes conexión a Internet. Se sincronizará en cuanto recuperes señal.", "warning");
      return;
    }
    const count = await window.OfflineManager.getPendingCount();
    if (count === 0) {
      this.showToast("No hay registros pendientes de sincronización.", "info");
      await this.syncLocalRevisionesServicio();
      return;
    }
    this.showToast(`Sincronizando ${count} registro(s) con el servidor...`, "info");
    await window.OfflineManager.syncAll();
    await this.syncLocalRevisionesServicio();
  },

  async loadBaseDataOffline() {
    try {
      const resEq = await fetch("/static/data/equipos_base.json");
      if (resEq.ok) {
        this.equiposBase = await resEq.json();
      }
    } catch (e) {
      console.warn("Carga de equipos_base.json en segundo plano:", e);
    }

    // Incorporar equipos creados localmente/personalizados
    try {
      const customEq = JSON.parse(localStorage.getItem("eemm_custom_equipos") || "[]");
      if (customEq && Array.isArray(customEq) && customEq.length > 0) {
        if (!this.equiposBase) this.equiposBase = [];
        this.equiposBase = [...customEq, ...this.equiposBase];
      }
    } catch (e) {
      console.warn("Carga de eemm_custom_equipos:", e);
    }

    try {
      const resPerf = await fetch("/static/data/perfiles_base.json");
      if (resPerf.ok) {
        this.perfilesBase = await resPerf.json();
      }
    } catch (e) {
      console.warn("Carga de perfiles_base.json en segundo plano:", e);
    }
  },

  searchEquiposOffline(query, estadoFilter = "", ubicacionFilter = "") {
    if (!this.equiposBase || this.equiposBase.length === 0) return [];
    const q = (query || "").toLowerCase().trim();
    const est = (estadoFilter || "").toLowerCase().trim();
    const ubi = (ubicacionFilter || "").toLowerCase().trim();
    const results = [];
    for (let i = 0; i < this.equiposBase.length; i++) {
      const eq = this.equiposBase[i];
      if (est && (eq.estado || "").toLowerCase().trim() !== est) continue;
      if (ubi && (eq.ubicacion || "").toLowerCase().trim() !== ubi) continue;
      const matchesQ = !q || (
        (eq.nombre && eq.nombre.toLowerCase().includes(q)) ||
        (eq.serie && eq.serie.toLowerCase().includes(q)) ||
        (eq.marca && eq.marca.toLowerCase().includes(q)) ||
        (eq.modelo && eq.modelo.toLowerCase().includes(q)) ||
        (eq.inventario && String(eq.inventario).toLowerCase().includes(q)) ||
        (eq.ubicacion && eq.ubicacion.toLowerCase().includes(q)) ||
        (eq.licitacion && eq.licitacion.toLowerCase().includes(q)) ||
        (eq.orden_compra && eq.orden_compra.toLowerCase().includes(q)) ||
        (eq.proveedor && eq.proveedor.toLowerCase().includes(q)) ||
        (eq.rut_proveedor && eq.rut_proveedor.toLowerCase().includes(q))
      );
      if (matchesQ) {
        results.push(eq);
        if (results.length >= 100) break;
      }
    }
    return results;
  },

  /* ==========================================================================
     TEMA: Modo Claro / Modo Oscuro
     ========================================================================== */
  initTheme() {
    const savedTheme = localStorage.getItem("eemm_theme") || "light";
    this.applyTheme(savedTheme);
  },

  applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("eemm_theme", theme);
    const sunIcon = document.getElementById("theme-icon-sun");
    const moonIcon = document.getElementById("theme-icon-moon");

    if (theme === "dark") {
      if (sunIcon) sunIcon.style.display = "block";
      if (moonIcon) moonIcon.style.display = "none";
    } else {
      if (sunIcon) sunIcon.style.display = "none";
      if (moonIcon) moonIcon.style.display = "block";
    }

    // Actualizar elementos dentro del menú desplegable
    const ddSun = document.getElementById("dropdown-icon-sun");
    const ddMoon = document.getElementById("dropdown-icon-moon");
    const ddTitle = document.getElementById("dropdown-theme-title");
    const ddDesc = document.getElementById("dropdown-theme-desc");

    if (theme === "dark") {
      if (ddSun) ddSun.style.display = "block";
      if (ddMoon) ddMoon.style.display = "none";
      if (ddTitle) ddTitle.textContent = "Cambiar a Modo Claro";
      if (ddDesc) ddDesc.textContent = "Apariencia con fondo blanco";
    } else {
      if (ddSun) ddSun.style.display = "none";
      if (ddMoon) ddMoon.style.display = "block";
      if (ddTitle) ddTitle.textContent = "Cambiar a Modo Oscuro";
      if (ddDesc) ddDesc.textContent = "Apariencia nocturna descansada";
    }

    if (this.signaturePad) {
      this.signaturePad.updateStrokeStyle();
    }
    if (this.servicioSignaturePad) {
      this.servicioSignaturePad.updateStrokeStyle();
    }
    if (this.entregaSignaturePad) {
      this.entregaSignaturePad.updateStrokeStyle();
    }
    if (this.entregaEquipoSignaturePad) {
      this.entregaEquipoSignaturePad.updateStrokeStyle();
    }

    if (window.AndroidBridge && typeof window.AndroidBridge.updateStatusBarTheme === "function") {
      try {
        window.AndroidBridge.updateStatusBarTheme(theme === "dark");
      } catch (e) {}
    }
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    this.applyTheme(next);
  },

  /* ==========================================================================
     NAVEGACIÓN SPA
     ========================================================================== */
  navigate(tabName) {
    if (!this.currentUser && tabName !== "login") {
      tabName = "login";
    }

    // Protección de rutas según perfil
    if (this.currentUser) {
      if (this.currentUser.rol === "ingeniero") {
        if (tabName === "chequeo" || tabName === "chequeo-servicio" || tabName === "admin") {
          tabName = "dashboard";
        }
      } else if (this.currentUser.rol !== "administrador") {
        if (tabName === "dashboard" || tabName === "admin") {
          tabName = "chequeo";
        }
      }
    }

    this.activeTab = tabName;

    // Ocultar todas las vistas
    const views = ["login", "modulo-selector", "tareas-diarias", "dashboard", "chequeo", "chequeo-servicio", "historial", "equipos", "admin", "inventario", "entregas", "entrega-equipos"];
    views.forEach((v) => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.style.display = v === tabName ? "block" : "none";
    });

    const sectionLabels = {
      "tareas-diarias": "Tareas Diarias",
      "chequeo": "Nuevo Chequeo",
      "chequeo-servicio": "Chequeo por Servicio",
      "historial": "Historial de Registros",
      "equipos": "Catálogo de Equipos (2.553)",
      "inventario": "Bodega / Insumos",
      "entregas": "Entrega de Accesorios",
      "entrega-equipos": "Entrega de Equipos",
      "dashboard": "Dashboard del Proyecto",
      "admin": "Panel de Administración"
    };

    const backBar = document.getElementById("section-back-bar");
    const backBarLabel = document.getElementById("section-current-label");

    if (tabName === "login" || tabName === "modulo-selector") {
      if (backBar) backBar.style.display = "none";
    } else if (this.currentUser) {
      if (backBar) backBar.style.display = "flex";
      if (backBarLabel) backBarLabel.textContent = sectionLabels[tabName] || "Sección Actual";

      // Mantener sincronizado el módulo activo según la pestaña navegada
      if (tabName === "tareas-diarias") {
        this.currentModule = "tareas-diarias";
      } else if (tabName === "inventario") {
        this.currentModule = "bodega";
      } else if (tabName === "entregas") {
        this.currentModule = "entregas";
      } else if (tabName === "entrega-equipos") {
        this.currentModule = "entrega-equipos";
      } else if (tabName === "chequeo" || tabName === "chequeo-servicio" || tabName === "historial" || tabName === "equipos" || tabName === "dashboard") {
        this.currentModule = "chequeo";
      }
      this.updateModuleSwitcherUI();
    }

    // Cargar datos según la vista
    if (tabName === "tareas-diarias") {
      this.loadTareasDiariasView();
    } else if (tabName === "dashboard") {
      this.loadProjectDashboard();
    } else if (tabName === "historial") {
      this.refreshCurrentHistorialTab();
    } else if (tabName === "equipos") {
      this.loadEquiposCatalog();
    } else if (tabName === "admin") {
      this.loadAdminDashboard();
    } else if (tabName === "inventario") {
      this.loadInventario();
    } else if (tabName === "entregas") {
      this.loadEntregasView();
      if (this.entregaSignaturePad) {
        setTimeout(() => this.entregaSignaturePad.initCanvas(), 100);
      }
    } else if (tabName === "entrega-equipos") {
      this.loadEntregaEquiposView();
      if (this.entregaEquipoSignaturePad) {
        setTimeout(() => this.entregaEquipoSignaturePad.initCanvas(), 100);
      }
    } else if (tabName === "chequeo" && this.signaturePad) {
      // Reajustar canvas para tamaño correcto
      setTimeout(() => this.signaturePad.initCanvas(), 100);
    } else if (tabName === "chequeo-servicio") {
      this.loadChequeoServicio();
      if (this.servicioSignaturePad) {
        setTimeout(() => this.servicioSignaturePad.initCanvas(), 100);
      }
    }
  },

  /* ==========================================================================
     AUTENTICACIÓN POR RUT Y CONTRASEÑA
     ========================================================================== */
  formatRutInput(input) {
    let val = input.value.replace(/[^0-9kK]/g, "");
    if (!val) { input.value = ""; return; }
    let dv = val.slice(-1);
    let rut = val.slice(0, -1);
    if (rut.length > 0) {
      rut = rut.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      input.value = `${rut}-${dv}`;
    } else {
      input.value = val;
    }
  },

  async handleLogin(e) {
    e.preventDefault();
    const rutInput = document.getElementById("login-rut").value.trim();
    const passInput = document.getElementById("login-pass").value;

    const btn = document.getElementById("btn-submit-login");
    btn.disabled = true;
    btn.textContent = "Verificando credenciales...";

    try {
      let data = null;
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rut: rutInput, password: passInput })
        });

        if (res.ok) {
          data = await res.json();
          // Guardar perfil en almacenamiento local para futuros accesos offline
          if (window.OfflineManager) {
            window.OfflineManager.cacheData("cached_user_" + rutInput.replace(/[^0-9kK]/g, "").toUpperCase(), data.user);
          }
        } else {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "RUT o contraseña incorrectos");
        }
      } catch (netErr) {
        // Si el error fue de credenciales incorrectas devueltas por el servidor, relanzarlo
        if (netErr.message && netErr.message.includes("incorrectos")) {
          throw netErr;
        }

        // Si fue un fallo de conexión, validar contra perfiles base locales
        const cleanRut = rutInput.replace(/[^0-9kK]/g, "").toUpperCase();
        const localProfiles = this.perfilesBase || [
          { nombre: "Administrador General", rut: "20.967.660-5", correo: "admin@eemm.cl", password: "4277", funcion: "Jefe de Servicio", tecnico: "Administrador del Sistema", rol: "administrador" },
          { nombre: "Patricio Bustamante", rut: "18.123.456-7", correo: "patriciobustamante.ec@gmail.com", password: "1234", funcion: "Tecnico EEMM", tecnico: "Patricio Bustamante", rol: "tecnico" },
          { nombre: "Martin Peralta", rut: "17.234.567-8", correo: "martin.peralta@gmail.com", password: "1234", funcion: "Tecnico EEMM", tecnico: "Martin Peralta", rol: "tecnico" },
          { nombre: "Luis Vallejos", rut: "16.345.678-9", correo: "equiposmedicos1.@gmail.com", password: "1234", funcion: "Tecnico EEMM", tecnico: "Luis Vallejos", rol: "tecnico" },
          { nombre: "Jorge Ambrosetti", rut: "15.456.789-0", correo: "jambrosettic@gmail.com", password: "1234", funcion: "Tecnico EEMM", tecnico: "Jorge Ambrosetti", rol: "tecnico" },
          { nombre: "Esteban", rut: "22.222.222-2", correo: "esteban@eemm.cl", password: "1234", funcion: "Ingeniero Clinico", tecnico: "Esteban", rol: "ingeniero" }
        ];

        const match = localProfiles.find(p => 
          (p.rut || "").replace(/[^0-9kK]/g, "").toUpperCase() === cleanRut && p.password === passInput
        );

        if (match) {
          data = {
            user: {
              id: match.id || 1,
              nombre: match.nombre,
              rut: match.rut,
              correo: match.correo,
              funcion: match.funcion,
              tecnico: match.tecnico,
              rol: match.rol
            }
          };
          this.showToast("Acceso concedido en modo local (Sin conexión)", "info");
        } else {
          throw new Error("Sin conexión a Internet y credenciales no reconocidas localmente");
        }
      }

      this.setSession(data.user);
      this.showToast(`Bienvenido/a, ${data.user.nombre} (${data.user.rol})`, "success");
    } catch (err) {
      this.showToast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Ingresar al Sistema";
    }
  },

  setSession(user) {
    this.currentUser = user;
    localStorage.setItem("eemm_user", JSON.stringify(user));

    // Mostrar menú desplegable de usuario y ocultar botón de tema aislado
    const ddContainer = document.getElementById("user-dropdown-container");
    if (ddContainer) ddContainer.style.display = "inline-block";

    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    if (themeToggleBtn) themeToggleBtn.style.display = "none";

    // Actualizar datos del disparador (Trigger)
    const initials = (user.nombre || user.tecnico || "U").charAt(0).toUpperCase();
    const initialsEl = document.getElementById("user-avatar-initials");
    if (initialsEl) initialsEl.textContent = initials;

    const nameEl = document.getElementById("header-user-name");
    if (nameEl) nameEl.textContent = user.tecnico || user.nombre;

    const roleBadge = document.getElementById("header-user-role");
    if (roleBadge) {
      const roleText = user.rol === "administrador" ? "Admin" : (user.rol === "ingeniero" ? "Ingeniero" : "Técnico");
      const roleClass = user.rol === "administrador" ? "badge-admin" : (user.rol === "ingeniero" ? "badge-ingeniero" : "badge-tecnico");
      roleBadge.textContent = roleText;
      roleBadge.className = `badge ${roleClass}`;
    }

    // Actualizar datos dentro del Menú Desplegable
    const ddInitials = document.getElementById("dropdown-avatar-initials");
    if (ddInitials) ddInitials.textContent = initials;

    const ddFullname = document.getElementById("dropdown-user-fullname");
    if (ddFullname) ddFullname.textContent = user.nombre || user.tecnico || "Usuario";

    const ddRut = document.getElementById("dropdown-user-rut");
    if (ddRut) ddRut.textContent = user.rut ? `RUT: ${user.rut}` : "RUT: No asignado";

    const ddRoleBadge = document.getElementById("dropdown-user-role-badge");
    if (ddRoleBadge) {
      const ddRoleText = user.rol === "administrador" ? "Administrador" : (user.rol === "ingeniero" ? "Ingeniero Clínico" : "Técnico EEMM");
      const ddRoleClass = user.rol === "administrador" ? "badge-admin" : (user.rol === "ingeniero" ? "badge-ingeniero" : "badge-tecnico");
      ddRoleBadge.textContent = ddRoleText;
      ddRoleBadge.className = `badge ${ddRoleClass}`;
    }

    // Cargar módulo preferido o por defecto
    const savedModule = localStorage.getItem("eemm_current_module");
    if (savedModule === "bodega" || savedModule === "chequeo") {
      this.currentModule = savedModule;
    } else {
      this.currentModule = "chequeo";
    }

    // Personalizar saludo del selector de módulos
    const greetingEl = document.getElementById("module-selector-greeting");
    if (greetingEl) {
      const name = user.tecnico || user.nombre || "Técnico";
      greetingEl.textContent = `Bienvenido/a, ${name}`;
    }

    // Banner de administración en selector de módulos
    const adminCard = document.getElementById("module-selector-admin-card");
    if (adminCard) {
      adminCard.style.display = user.rol === "administrador" ? "flex" : "none";
    }

    // Banner de dashboard en selector de módulos (para Admin e Ingeniero)
    const dashCard = document.getElementById("module-selector-dashboard-card");
    if (dashCard) {
      dashCard.style.display = (user.rol === "administrador" || user.rol === "ingeniero") ? "flex" : "none";
    }

    // Pestaña Admin visible solo si rol === 'administrador'
    const adminTab = document.getElementById("nav-tab-admin");
    if (adminTab) {
      adminTab.style.display = user.rol === "administrador" ? "flex" : "none";
    }

    // Pestaña Dashboard visible para 'administrador' e 'ingeniero'
    const dashTab = document.getElementById("nav-tab-dashboard");
    if (dashTab) {
      dashTab.style.display = (user.rol === "administrador" || user.rol === "ingeniero") ? "flex" : "none";
    }

    // Sincronizar botones de cambio de módulo
    this.updateModuleSwitcherUI();

    // Adaptar tarjeta de módulo chequeos en selector para perfil Ingeniero
    const btnChequeoMain = document.getElementById("module-btn-chequeo-main");
    if (btnChequeoMain) {
      if (user.rol === "ingeniero") {
        btnChequeoMain.setAttribute("onclick", "app.selectModule('chequeo', 'historial')");
        const spanText = btnChequeoMain.querySelector("span");
        if (spanText) spanText.textContent = "Ver Historial & Equipos";
      } else {
        btnChequeoMain.setAttribute("onclick", "app.selectModule('chequeo', 'chequeo')");
        const spanText = btnChequeoMain.querySelector("span");
        if (spanText) spanText.textContent = "Nuevo Chequeo";
      }
    }
    const btnServicioSub = document.getElementById("module-btn-servicio");
    if (btnServicioSub) {
      btnServicioSub.style.display = user.rol === "ingeniero" ? "none" : "inline-flex";
    }

    // Badge técnico en formulario
    const formTecnicoBadge = document.getElementById("chequeo-tecnico-badge");
    if (formTecnicoBadge) formTecnicoBadge.textContent = user.tecnico || user.nombre;

    // Ir siempre al Sub-Menú Selector de Módulos al iniciar sesión
    this.navigate("modulo-selector");
  },

  logout() {
    this.closeUserDropdown();
    this.currentUser = null;
    localStorage.removeItem("eemm_user");

    const ddContainer = document.getElementById("user-dropdown-container");
    if (ddContainer) ddContainer.style.display = "none";

    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    if (themeToggleBtn) themeToggleBtn.style.display = "inline-flex";

    const backBar = document.getElementById("section-back-bar");
    if (backBar) backBar.style.display = "none";

    this.navigate("login");
    this.showToast("Has cerrado sesión.", "info");
  },

  /* ==========================================================================
     MENÚ DESPLEGABLE DE USUARIO Y CAMBIO DE CONTRASEÑA
     ========================================================================== */
  toggleUserDropdown(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const wrapper = document.getElementById("user-dropdown-container");
    if (!wrapper) return;
    const isOpen = wrapper.classList.contains("open");
    if (isOpen) {
      this.closeUserDropdown();
    } else {
      wrapper.classList.add("open");
      const btn = document.getElementById("user-dropdown-btn");
      if (btn) btn.setAttribute("aria-expanded", "true");
    }
  },

  closeUserDropdown() {
    const wrapper = document.getElementById("user-dropdown-container");
    if (wrapper) {
      wrapper.classList.remove("open");
      const btn = document.getElementById("user-dropdown-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  },

  /* ==========================================================================
     MODAL EDITAR PERFIL DE USUARIO Y FIRMA DIGITAL
     ========================================================================== */
  async openEditProfileModal() {
    this.closeUserDropdown();
    if (!this.currentUser) {
      this.showToast("Debes iniciar sesión para editar tu perfil.", "warning");
      return;
    }

    const modal = document.getElementById("modal-edit-profile");
    if (!modal) return;

    // Llenar datos informativos de cabecera
    const initials = (this.currentUser.nombre || this.currentUser.tecnico || "U").charAt(0).toUpperCase();
    const initialsEl = document.getElementById("ep-avatar-initials");
    if (initialsEl) initialsEl.textContent = initials;

    const nameEl = document.getElementById("ep-user-name");
    if (nameEl) nameEl.textContent = this.currentUser.nombre || this.currentUser.tecnico || "Usuario";

    const rutEl = document.getElementById("ep-user-rut");
    if (rutEl) rutEl.textContent = this.currentUser.rut ? `RUT: ${this.currentUser.rut}` : "RUT: No registrado";

    const roleEl = document.getElementById("ep-user-role-badge");
    if (roleEl) {
      const r = this.currentUser.rol || "tecnico";
      roleEl.textContent = r === "administrador" ? "Administrador" : (r === "ingeniero" ? "Ingeniero" : "Técnico");
      roleEl.className = `badge ${r === "administrador" ? "badge-admin" : (r === "ingeniero" ? "badge-ingeniero" : "badge-tecnico")}`;
    }

    // Campo correo
    const correoInput = document.getElementById("ep-correo");
    if (correoInput) correoInput.value = this.currentUser.correo || "";

    // Limpiar campos de contraseña
    const currPass = document.getElementById("ep-current-password");
    if (currPass) currPass.value = "";
    const newPass = document.getElementById("ep-new-password");
    if (newPass) newPass.value = "";
    const confPass = document.getElementById("ep-confirm-password");
    if (confPass) confPass.value = "";

    // Resetear firma pendiente y archivo
    this.profilePendingSignature = null;
    const fileInput = document.getElementById("ep-firma-file-input");
    if (fileInput) fileInput.value = "";

    // Mostrar estado de firma actual
    this.renderCurrentProfileSignaturePreview();

    // Mostrar modal
    modal.classList.add("active");

    // Inicializar signature pad
    setTimeout(() => {
      if (!this.profileSignaturePad) {
        if (typeof SignaturePad !== "undefined") {
          this.profileSignaturePad = new SignaturePad("ep-signature-canvas");
        }
      } else {
        this.profileSignaturePad.clear();
        this.profileSignaturePad.initCanvas();
      }
    }, 150);

    // Consultar datos frescos del servidor
    try {
      const res = await fetch(`/api/auth/profile/${this.currentUser.id}`);
      if (res.ok) {
        const freshUser = await res.json();
        this.currentUser.correo = freshUser.correo;
        this.currentUser.firma = freshUser.firma;
        if (correoInput) correoInput.value = freshUser.correo || "";
        this.renderCurrentProfileSignaturePreview();
        localStorage.setItem("eemm_user", JSON.stringify(this.currentUser));
      }
    } catch (e) {}
  },

  renderCurrentProfileSignaturePreview() {
    const previewBox = document.getElementById("ep-current-firma-preview");
    if (!previewBox) return;

    if (this.profilePendingSignature === "CLEAR") {
      previewBox.innerHTML = `
        <span style="font-size: 0.78rem; color: var(--danger, #ef4444); font-weight: 600;">
          Firma marcada para eliminación. Guarda los cambios para confirmar.
        </span>
      `;
      return;
    }

    if (this.profilePendingSignature && this.profilePendingSignature.startsWith("data:image")) {
      previewBox.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
          <img src="${this.profilePendingSignature}" alt="Nueva firma cargada" style="max-height: 52px; max-width: 220px; object-fit: contain;">
          <span style="font-size: 0.72rem; color: var(--success, #10b981); font-weight: 600;">
            Nueva imagen de firma cargada (Lista para guardar)
          </span>
        </div>
      `;
      return;
    }

    const currentFirma = this.currentUser && this.currentUser.firma;
    if (currentFirma) {
      previewBox.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
          <img src="${currentFirma}?t=${Date.now()}" alt="Firma digital registrada" style="max-height: 52px; max-width: 220px; object-fit: contain;">
          <span style="font-size: 0.72rem; color: var(--text-secondary);">
            Firma digital activa guardada en tu cuenta
          </span>
        </div>
      `;
    } else {
      previewBox.innerHTML = `
        <span style="font-size: 0.75rem; color: var(--text-tertiary);">
          No tienes una firma guardada aún. Sube un archivo PNG/JPG o dibújala abajo.
        </span>
      `;
    }
  },

  closeEditProfileModal() {
    const modal = document.getElementById("modal-edit-profile");
    if (modal) modal.classList.remove("active");
    this.profilePendingSignature = null;
    if (this.profileSignaturePad) {
      this.profileSignaturePad.clear();
    }
  },

  handleProfileFirmaUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      this.showToast("Por favor selecciona un archivo de imagen válido (PNG, JPG o WebP)", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.profilePendingSignature = e.target.result;
      if (this.profileSignaturePad) {
        this.profileSignaturePad.clear();
      }
      this.renderCurrentProfileSignaturePreview();
      this.showToast("Imagen de firma cargada. Haz clic en 'Guardar Cambios' para confirmarla.", "info");
    };
    reader.onerror = () => {
      this.showToast("Error al leer el archivo de firma", "error");
    };
    reader.readAsDataURL(file);
  },

  clearProfileCanvas() {
    if (this.profileSignaturePad) {
      this.profileSignaturePad.clear();
    }
  },

  clearProfileSignature() {
    this.profilePendingSignature = "CLEAR";
    if (this.profileSignaturePad) {
      this.profileSignaturePad.clear();
    }
    const fileInput = document.getElementById("ep-firma-file-input");
    if (fileInput) fileInput.value = "";
    this.renderCurrentProfileSignaturePreview();
    this.showToast("Firma seleccionada para borrar. Haz clic en 'Guardar Cambios' para aplicar.", "warning");
  },

  async submitEditProfile(e) {
    e.preventDefault();
    if (!this.currentUser) {
      this.showToast("Debes iniciar sesión para actualizar tu perfil.", "error");
      return;
    }

    const correoInput = document.getElementById("ep-correo");
    const correo = correoInput ? correoInput.value.trim() : "";
    if (!correo || !correo.includes("@") || !correo.includes(".")) {
      this.showToast("Por favor ingresa un correo electrónico válido.", "warning");
      if (correoInput) correoInput.focus();
      return;
    }

    const currentPwd = document.getElementById("ep-current-password") ? document.getElementById("ep-current-password").value : "";
    const newPwd = document.getElementById("ep-new-password") ? document.getElementById("ep-new-password").value : "";
    const confirmPwd = document.getElementById("ep-confirm-password") ? document.getElementById("ep-confirm-password").value : "";

    if (newPwd) {
      if (newPwd.length < 4) {
        this.showToast("La nueva contraseña debe tener al menos 4 caracteres.", "warning");
        return;
      }
      if (newPwd !== confirmPwd) {
        this.showToast("Las nuevas contraseñas no coinciden.", "warning");
        return;
      }
      if (!currentPwd) {
        this.showToast("Por favor ingresa tu contraseña actual para confirmar el cambio de clave.", "warning");
        return;
      }
    }

    // Determinar la firma a enviar
    let firmaToSend = null;
    if (this.profilePendingSignature === "CLEAR") {
      firmaToSend = "CLEAR";
    } else if (this.profilePendingSignature && this.profilePendingSignature.startsWith("data:image")) {
      firmaToSend = this.profilePendingSignature;
    } else if (this.profileSignaturePad && !this.profileSignaturePad.isEmpty()) {
      firmaToSend = this.profileSignaturePad.toDataURL();
    }

    const submitBtn = document.getElementById("btn-submit-edit-profile");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm" style="width:14px;height:14px;border-width:2px;"></span> Guardando...`;
    }

    try {
      const payload = {
        user_id: this.currentUser.id,
        correo: correo
      };
      if (newPwd) {
        payload.current_password = currentPwd;
        payload.new_password = newPwd;
      }
      if (firmaToSend !== null) {
        payload.firma = firmaToSend;
      }

      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Error al actualizar perfil");
      }

      // Actualizar datos del usuario en sesión local
      if (data.user) {
        this.currentUser = { ...this.currentUser, ...data.user };
        localStorage.setItem("eemm_user", JSON.stringify(this.currentUser));
      }

      this.closeEditProfileModal();
      this.showToast("¡Datos y firma actualizados correctamente!", "success");

    } catch (err) {
      console.error("Error al actualizar perfil:", err);
      this.showToast(err.message || "Error al actualizar perfil y firma", "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
          Guardar Cambios
        `;
      }
    }
  },

  openChangePasswordModal() {
    this.closeUserDropdown();
    const modal = document.getElementById("modal-change-password");
    if (!modal) return;
    const form = document.getElementById("form-change-password");
    if (form) form.reset();
    modal.classList.add("active");
    setTimeout(() => {
      const input = document.getElementById("cp-current-password");
      if (input) input.focus();
    }, 100);
  },

  closeChangePasswordModal() {
    const modal = document.getElementById("modal-change-password");
    if (modal) modal.classList.remove("active");
  },

  async submitChangePassword(e) {
    e.preventDefault();
    if (!this.currentUser) {
      this.showToast("Debes iniciar sesión para realizar esta acción.", "error");
      return;
    }

    const currentPwd = document.getElementById("cp-current-password").value;
    const newPwd = document.getElementById("cp-new-password").value;
    const confirmPwd = document.getElementById("cp-confirm-password").value;

    if (!currentPwd || !newPwd || !confirmPwd) {
      this.showToast("Por favor completa todos los campos requeridos.", "warning");
      return;
    }

    if (newPwd.length < 4) {
      this.showToast("La nueva contraseña debe tener al menos 4 caracteres.", "warning");
      return;
    }

    if (newPwd !== confirmPwd) {
      this.showToast("Las nuevas contraseñas no coinciden.", "warning");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-change-password");
    submitBtn.disabled = true;
    submitBtn.textContent = "Actualizando...";

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: this.currentUser.id,
          current_password: currentPwd,
          new_password: newPwd
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Error al actualizar la contraseña");
      }

      // Actualizar también la contraseña en memoria y en perfilesBase si existe
      if (this.perfilesBase && Array.isArray(this.perfilesBase)) {
        const pIndex = this.perfilesBase.findIndex(p => p.id === this.currentUser.id);
        if (pIndex !== -1) {
          this.perfilesBase[pIndex].password = newPwd;
          if (window.OfflineManager) {
            window.OfflineManager.cacheData("perfiles_base", this.perfilesBase);
          }
        }
      }

      this.closeChangePasswordModal();
      this.showToast("¡Contraseña actualizada exitosamente!", "success");
    } catch (err) {
      console.error("Error al cambiar contraseña:", err);
      this.showToast(err.message || "Error al actualizar la contraseña", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Actualizar Contraseña";
    }
  },

  /* ==========================================================================
     GESTIÓN DE MÓDULOS (CHEQUEO & EQUIPOS vs BODEGA & INSUMOS)
     ========================================================================== */
  selectModule(moduleName, targetTab) {
    this.currentModule = moduleName;
    localStorage.setItem("eemm_current_module", moduleName);

    // Navegar a la pestaña solicitada dentro del módulo (aislada sin barra de otras secciones)
    if (targetTab) {
      this.navigate(targetTab);
    } else {
      if (moduleName === "tareas-diarias") {
        this.navigate("tareas-diarias");
      } else if (moduleName === "bodega") {
        this.navigate("inventario");
      } else if (moduleName === "entregas") {
        this.navigate("entregas");
      } else if (moduleName === "entrega-equipos") {
        this.navigate("entrega-equipos");
      } else {
        if (this.currentUser && this.currentUser.rol === "ingeniero") {
          this.navigate("dashboard");
        } else {
          this.navigate("chequeo");
        }
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  toggleModuleSwitch() {
    this.closeUserDropdown();
    this.goToModuleSelector();
  },

  goToModuleSelector() {
    this.closeUserDropdown();
    const backBar = document.getElementById("section-back-bar");
    if (backBar) backBar.style.display = "none";
    this.navigate("modulo-selector");
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  updateModuleSwitcherUI() {
    const isBodega = this.currentModule === "bodega";
    const isIngeniero = this.currentUser && this.currentUser.rol === "ingeniero";
    const isAdmin = this.currentUser && this.currentUser.rol === "administrador";

    // 1. Grupos de pestañas en la barra superior
    const tabsChequeo = document.getElementById("nav-tabs-chequeo");
    const tabsBodega = document.getElementById("nav-tabs-bodega");
    if (tabsChequeo) {
      tabsChequeo.style.display = isBodega ? "none" : "flex";
      const btnChequeo = tabsChequeo.querySelector('[data-tab="chequeo"]');
      const btnServicio = tabsChequeo.querySelector('[data-tab="chequeo-servicio"]');
      if (btnChequeo) btnChequeo.style.display = isIngeniero ? "none" : "inline-flex";
      if (btnServicio) btnServicio.style.display = isIngeniero ? "none" : "inline-flex";
    }
    if (tabsBodega) tabsBodega.style.display = isBodega ? "flex" : "none";

    // Pestañas globales en la barra superior
    const tareasTab = document.getElementById("nav-tab-tareas-diarias");
    if (tareasTab) {
      tareasTab.style.display = "inline-flex";
    }

    const entregasTab = document.getElementById("nav-tab-entregas");
    if (entregasTab) {
      entregasTab.style.display = "inline-flex";
    }

    const dashTab = document.getElementById("nav-tab-dashboard");
    if (dashTab) {
      dashTab.style.display = (isAdmin || isIngeniero) ? "inline-flex" : "none";
    }
    const adminTab = document.getElementById("nav-tab-admin");
    if (adminTab) {
      adminTab.style.display = isAdmin ? "inline-flex" : "none";
    }

    // 2. Botón de conmutación rápida en la barra de navegación
    const navSwitchLabel = document.getElementById("nav-switch-label");
    if (navSwitchLabel) {
      navSwitchLabel.textContent = isBodega ? (isIngeniero ? "Ir a Dashboard 📊" : "Ir a Chequeos 🩺") : "Ir a Bodega 📦";
    }

    // 3. Botón de conmutación dentro del Menú Desplegable de Usuario
    const ddTitle = document.getElementById("dropdown-module-switch-title");
    const ddDesc = document.getElementById("dropdown-module-switch-desc");
    const iconToBodega = document.getElementById("dropdown-icon-to-bodega");
    const iconToChequeo = document.getElementById("dropdown-icon-to-chequeo");

    if (isBodega) {
      if (ddTitle) ddTitle.textContent = isIngeniero ? "Cambiar a Panel Principal" : "Cambiar a Módulo Chequeo";
      if (ddDesc) ddDesc.textContent = isIngeniero ? "Dashboard, Historial y Equipos" : "Nuevo Chequeo, Historial y Equipos";
      if (iconToBodega) iconToBodega.style.display = "none";
      if (iconToChequeo) iconToChequeo.style.display = "inline-block";
    } else {
      if (ddTitle) ddTitle.textContent = "Cambiar a Módulo Bodega";
      if (ddDesc) ddDesc.textContent = "Equipos de Bodega, Insumos y Racks";
      if (iconToBodega) iconToBodega.style.display = "inline-block";
      if (iconToChequeo) iconToChequeo.style.display = "none";
    }
  },

  /* ==========================================================================
     CATÁLOGOS: Unidades & Checklist
     ========================================================================== */
  async loadUnidades() {
    try {
      let unidades = [];
      try {
        const res = await fetch("/api/unidades");
        if (res.ok) {
          unidades = await res.json();
          if (window.OfflineManager) {
            window.OfflineManager.cacheData("unidades", unidades);
          }
        }
      } catch (netErr) {
        // Fallback a caché local si estamos sin conexión
        if (window.OfflineManager) {
          unidades = (await window.OfflineManager.getCachedData("unidades")) || [];
        }
      }

      // Si aún está vacío (primera carga sin red), usar catálogo oficial de 50 servicios
      if (!unidades || unidades.length === 0) {
        unidades = [...this.serviciosClinicosOficiales];
      } else {
        // Asegurar que todos los servicios oficiales estén presentes y ordenados
        const setUnidades = new Set([...unidades, ...this.serviciosClinicosOficiales]);
        unidades = Array.from(setUnidades).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
      }
      
      const select = document.getElementById("select-unidad");
      const filtro = document.getElementById("filtro-historial-unidad");
      const selectServicio = document.getElementById("select-servicio-clinico");
      const selectTdServicio = document.getElementById("td-item-servicio");
      if (select) select.innerHTML = '<option value="">-- Seleccionar Servicio / Unidad --</option>';
      if (filtro) filtro.innerHTML = '<option value="">Todas las Unidades</option>';
      if (selectServicio) selectServicio.innerHTML = '<option value="">-- Selecciona el Servicio Clínico --</option>';
      if (selectTdServicio) selectTdServicio.innerHTML = '<option value="">-- Selecciona el Servicio Clínico --</option>';
      
      unidades.forEach((u) => {
        [select, filtro, selectServicio, selectTdServicio].forEach((sel) => {
          if (sel) {
            const opt = document.createElement("option");
            opt.value = u;
            opt.textContent = u;
            sel.appendChild(opt);
          }
        });
      });

      if (selectServicio && this.selectedServicioClinico) {
        selectServicio.value = this.selectedServicioClinico;
      }
    } catch (e) {
      console.error("Error cargando unidades:", e);
    }
  },

  renderPlaceholderChecklist() {
    this.currentCategory = null;
    this.currentChecklistItems = [];
    this.checklistValues = {};

    const badge = document.getElementById("checklist-category-badge");
    if (badge) {
      badge.textContent = "Sin equipo seleccionado";
      badge.className = "badge";
    }

    const hint = document.getElementById("checklist-count-hint");
    if (hint) hint.textContent = "";

    const container = document.getElementById("checklist-container");
    if (!container) return;
    container.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 1.5rem 1rem; text-align: center; color: var(--text-tertiary); background: var(--bg-subtle); border: 1px dashed var(--border); border-radius: var(--radius-md); font-size: 0.825rem;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin: 0 auto 6px; display: block; opacity: 0.5;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        Selecciona un equipo médico en el buscador para cargar automáticamente su pauta de revisión
      </div>
    `;
  },

  resolveCategory(cat) {
    if (!cat) return "GENERAL";
    let clean = cat.toString().trim().toUpperCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (this.pautasPorCategoria[clean]) return clean;
    if (clean === "OPTICAS") return "OPTICA";
    if (clean === "CENTRIFUGA") return "LABORATORIO";
    if (clean === "REABILITACION") return "GENERAL";
    return "GENERAL";
  },

  setCategory(cat) {
    const resolved = this.resolveCategory(cat);
    this.currentCategory = resolved;

    const badge = document.getElementById("checklist-category-badge");
    if (badge) {
      badge.textContent = resolved;
      badge.className = "badge badge-tecnico";
    }

    this.currentChecklistItems = this.pautasPorCategoria[resolved] || this.pautasPorCategoria["GENERAL"];

    const hint = document.getElementById("checklist-count-hint");
    if (hint) {
      hint.textContent = `${this.currentChecklistItems.length} puntos de revisión`;
    }

    this.renderChecklist();
  },

  renderChecklist() {
    const container = document.getElementById("checklist-container");
    if (!container) return;
    container.innerHTML = "";
    this.checklistValues = {};

    this.currentChecklistItems.forEach((item, idx) => {
      this.checklistValues[idx] = "OK"; // Por defecto OK

      const row = document.createElement("div");
      row.className = "checklist-item";
      row.innerHTML = `
        <span class="checklist-label">${idx + 1}. ${item}</span>
        <div class="toggle-group" data-index="${idx}">
          <button type="button" class="toggle-btn active-ok" data-val="OK">OK</button>
          <button type="button" class="toggle-btn" data-val="NO">NO</button>
          <button type="button" class="toggle-btn" data-val="NA">N/A</button>
        </div>
      `;

      const buttons = row.querySelectorAll(".toggle-btn");
      buttons.forEach((b) => {
        b.addEventListener("click", () => {
          buttons.forEach((btn) => btn.className = "toggle-btn");
          const val = b.dataset.val;
          this.checklistValues[idx] = val;
          if (val === "OK") b.classList.add("active-ok");
          else if (val === "NO") b.classList.add("active-no");
          else b.classList.add("active-na");
        });
      });

      container.appendChild(row);
    });
  },

  /* ==========================================================================
     BUSCADOR Y AUTOCOMPLETADO DE EQUIPOS (2.553 Equipos)
     ========================================================================== */
  initAutocomplete() {
    const input = document.getElementById("input-equipo-search");
    const dropdown = document.getElementById("autocomplete-list");

    input.addEventListener("input", () => {
      clearTimeout(this.debounceTimers.equipos);
      const val = input.value.trim();

      if (val.length < 2) {
        dropdown.style.display = "none";
        return;
      }

      this.debounceTimers.equipos = setTimeout(async () => {
        let equipos = [];
        // Si hay conexión activa, intentar buscar en el servidor
        if (window.OfflineManager && window.OfflineManager.isOnline) {
          try {
            const res = await fetch(`/api/equipos?q=${encodeURIComponent(val)}&limit=15`);
            if (res.ok) equipos = await res.json();
          } catch (e) {
            // Fallback a búsqueda local si la red falla
          }
        }

        // Si estamos sin conexión o el servidor no respondió, buscar en el catálogo local de 2.553 equipos
        if (!equipos || equipos.length === 0) {
          equipos = this.searchEquiposOffline(val);
        }

        this.renderAutocomplete(equipos, dropdown);
      }, 150);
    });

    // Cerrar al hacer clic fuera
    document.addEventListener("click", (e) => {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = "none";
      }
    });
  },

  renderAutocomplete(equipos, dropdown) {
    if (equipos.length === 0) {
      dropdown.innerHTML = `<div style="padding:0.75rem; text-align:center; color:var(--text-muted); font-size:0.8rem;">No se encontraron equipos</div>`;
      dropdown.style.display = "block";
      return;
    }

    dropdown.innerHTML = "";
    equipos.forEach((eq) => {
      const item = document.createElement("div");
      item.className = "autocomplete-item";
      item.innerHTML = `
        <div class="autocomplete-item-title">${eq.nombre}</div>
        <div class="autocomplete-item-meta">
          <span><strong>Marca:</strong> ${eq.marca || "S/M"}</span>
          <span><strong>Modelo:</strong> ${eq.modelo || "S/M"}</span>
          <span><strong>Serie:</strong> ${eq.serie || "S/N"}</span>
          <span><strong>Cat:</strong> ${eq.categoria || "-"}</span>
        </div>
      `;

      item.onclick = () => {
        this.selectEquipment(eq);
        dropdown.style.display = "none";
      };

      dropdown.appendChild(item);
    });

    dropdown.style.display = "block";
  },

  selectEquipment(eq) {
    this.selectedEquipment = eq;
    document.getElementById("input-equipo-search").value = eq.nombre;

    // Mostrar strip preview
    const preview = document.getElementById("selected-equipment-card");
    document.getElementById("preview-nombre").textContent = eq.nombre;
    const marcaModelo = [eq.marca, eq.modelo].filter(Boolean).join(" · ") || "Sin marca/modelo";
    const mmEl = document.getElementById("preview-marca-modelo");
    if (mmEl) mmEl.textContent = marcaModelo;
    document.getElementById("preview-serie").textContent = eq.serie || "S/N";
    document.getElementById("preview-categoria").textContent = eq.categoria || "General";
    document.getElementById("preview-estado").textContent = eq.estado || "Operativo";

    preview.style.display = "grid";

    // Auto-ajustar pauta preventiva a la categoría del equipo
    this.setCategory(eq.categoria);
  },

  clearSignature() {
    if (this.signaturePad) {
      this.signaturePad.clear();
    }
  },

  resetChequeoForm() {
    this.selectedEquipment = null;
    document.getElementById("input-equipo-search").value = "";
    document.getElementById("selected-equipment-card").style.display = "none";
    document.getElementById("select-unidad").value = "";
    document.getElementById("input-obs").value = "";
    document.getElementById("input-firma-nombre").value = "";
    this.renderPlaceholderChecklist();
    if (this.photoManager) this.photoManager.clearAll();
    if (this.signaturePad) this.signaturePad.clear();
  },

  /* ==========================================================================
     ENVÍO DE CHEQUEO PREVENTIVO
     ========================================================================== */
  async submitChequeo(e) {
    e.preventDefault();

    if (!this.selectedEquipment) {
      this.showToast("Por favor selecciona un equipo médico de la lista.", "error");
      document.getElementById("input-equipo-search").focus();
      return;
    }

    const unidad = document.getElementById("select-unidad").value;
    if (!unidad) {
      this.showToast("Por favor selecciona la unidad o servicio hospitalario.", "error");
      document.getElementById("select-unidad").focus();
      return;
    }

    // Validar firma
    if (this.signaturePad.isEmpty()) {
      this.showToast("Por favor dibuja la firma digital de recepción antes de guardar.", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-chequeo");
    submitBtn.disabled = true;
    submitBtn.innerHTML = "Guardando chequeo...";

    try {
      // Recopilar respuestas según los ítems de la pauta activa
      const respuestas = this.currentChecklistItems.map((item, idx) => ({
        item: item,
        val: this.checklistValues[idx] || "OK"
      }));

      // Fotos y Firma
      const fotos = this.photoManager.getPhotos().filter(Boolean);
      const firma = this.signaturePad.toDataURL();
      const firmaNombre = document.getElementById("input-firma-nombre").value.trim();

      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const payload = {
        usuario: this.currentUser ? (this.currentUser.tecnico || this.currentUser.nombre) : "Técnico",
        nombre_equipo: this.selectedEquipment.nombre,
        marca: this.selectedEquipment.marca || "",
        modelo: this.selectedEquipment.modelo || "",
        serie: this.selectedEquipment.serie || "",
        unidad: unidad,
        categoria: this.currentCategory || "GENERAL",
        respuestas: respuestas,
        obs: document.getElementById("input-obs").value.trim(),
        fotos: fotos,
        firma: firma,
        firma_nombre: firmaNombre,
        fecha: nowStr
      };

      const extraInfo = {
        nombre_equipo: payload.nombre_equipo,
        marca: payload.marca,
        modelo: payload.modelo,
        serie: payload.serie,
        unidad: payload.unidad,
        categoria: payload.categoria,
        usuario: payload.usuario,
        fecha: payload.fecha,
        fotosCount: fotos.length,
        hasFirma: !!firma
      };

      // Si estamos sin conexión, guardar directamente en la base de datos local
      if (window.OfflineManager && !window.OfflineManager.isOnline) {
        await window.OfflineManager.queueRequest("chequeo", "/api/chequeos", "POST", payload, extraInfo);
        this.showToast("💾 Chequeo guardado localmente (Sin conexión). Se sincronizará automáticamente al recuperar señal.", "warning");
        this.resetChequeoForm();
        this.navigate("historial");
        return;
      }

      // Si parece online, intentar enviar por red
      try {
        const res = await fetch("/api/chequeos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          throw new Error("Error en el servidor al registrar chequeo");
        }

        const result = await res.json();
        this.showToast("¡Chequeo preventivo guardado exitosamente!", "success");
        this.resetChequeoForm();
        this.navigate("historial");

      } catch (netErr) {
        // Si falló por corte repentino de red, guardar en cola local
        console.warn("Fallo de conexión al enviar chequeo, guardando localmente:", netErr);
        if (window.OfflineManager) {
          await window.OfflineManager.queueRequest("chequeo", "/api/chequeos", "POST", payload, extraInfo);
          this.showToast("💾 Sin conexión: El chequeo quedó guardado localmente y se subirá automáticamente.", "warning");
          this.resetChequeoForm();
          this.navigate("historial");
        } else {
          throw netErr;
        }
      }

    } catch (err) {
      console.error(err);
      this.showToast(err.message || "Error al registrar el chequeo preventivo", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
        Registrar Chequeo Preventivo
      `;
    }
  },

  /* ==========================================================================
     CHEQUEO POR SERVICIO CLÍNICO (Por Lote y Reporte Consolidado)
     ========================================================================== */
  loadChequeoServicio() {
    const badge = document.getElementById("servicio-tecnico-badge");
    if (badge && this.currentUser) {
      badge.textContent = this.currentUser.nombre;
    }
    this.renderServicioBatchUI();
    if (this.servicioSignaturePad) {
      setTimeout(() => this.servicioSignaturePad.initCanvas(), 100);
    }
  },

  onServicioClinicoChange() {
    const select = document.getElementById("select-servicio-clinico");
    const newService = select ? select.value.trim() : "";

    if (this.servicioBatchEquipos.length > 0 && this.selectedServicioClinico && newService !== this.selectedServicioClinico) {
      const confirmChange = confirm(
        `Tienes ${this.servicioBatchEquipos.length} equipo(s) acumulados en la revisión activa de "${this.selectedServicioClinico}".\n\n¿Deseas cambiar de servicio y reiniciar la revisión actual?`
      );
      if (!confirmChange) {
        if (select) select.value = this.selectedServicioClinico;
        return;
      }
      this.servicioBatchEquipos = [];
    }

    this.selectedServicioClinico = newService;
    this.renderServicioBatchUI();
  },

  initServicioAutocomplete() {
    const input = document.getElementById("input-servicio-equipo-search");
    const dropdown = document.getElementById("servicio-autocomplete-list");
    if (!input || !dropdown) return;

    input.addEventListener("input", () => {
      clearTimeout(this.debounceTimers.servicioEquipos);
      const val = input.value.trim();

      if (val.length < 2) {
        dropdown.style.display = "none";
        return;
      }

      this.debounceTimers.servicioEquipos = setTimeout(async () => {
        let equipos = [];
        if (window.OfflineManager && window.OfflineManager.isOnline) {
          try {
            const res = await fetch(`/api/equipos?q=${encodeURIComponent(val)}&limit=15`);
            if (res.ok) equipos = await res.json();
          } catch (e) {
            // fallback
          }
        }

        if (!equipos || equipos.length === 0) {
          equipos = this.searchEquiposOffline(val);
        }

        this.renderServicioAutocomplete(equipos, dropdown);
      }, 150);
    });

    document.addEventListener("click", (e) => {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = "none";
      }
    });
  },

  renderServicioAutocomplete(equipos, dropdown) {
    dropdown.innerHTML = "";
    if (!equipos || equipos.length === 0) {
      const item = document.createElement("div");
      item.className = "autocomplete-item";
      item.style.color = "var(--text-tertiary)";
      item.textContent = "No se encontraron equipos coincidentes";
      dropdown.appendChild(item);
      dropdown.style.display = "block";
      return;
    }

    equipos.slice(0, 10).forEach((eq) => {
      const item = document.createElement("div");
      item.className = "autocomplete-item";
      const serie = eq.serie ? String(eq.serie).trim() : "S/N";
      const marca = eq.marca ? String(eq.marca).trim() : "";
      const modelo = eq.modelo ? String(eq.modelo).trim() : "";
      const infoMarcaModelo = [marca, modelo].filter(Boolean).join(" - ");

      item.innerHTML = `
        <div class="ac-title">${eq.nombre || "Equipo Médico"}</div>
        <div class="ac-meta">
          <span>${infoMarcaModelo || "Sin marca/modelo"}</span>
          <span>•</span>
          <span style="font-family: var(--font-mono); color: var(--primary);">Serie: ${serie}</span>
          <span>•</span>
          <span class="badge" style="font-size: 0.65rem;">${eq.categoria || "GENERAL"}</span>
        </div>
      `;

      item.addEventListener("click", () => {
        this.selectServicioEquipment(eq);
        dropdown.style.display = "none";
      });

      dropdown.appendChild(item);
    });

    dropdown.style.display = "block";
  },

  selectServicioEquipment(equipo) {
    this.servicioSelectedEquipment = equipo;

    const input = document.getElementById("input-servicio-equipo-search");
    if (input) input.value = `${equipo.nombre} (S/N: ${equipo.serie || "S/N"})`;

    const card = document.getElementById("servicio-selected-equipment-card");
    if (card) {
      document.getElementById("servicio-preview-nombre").textContent = equipo.nombre || "-";
      document.getElementById("servicio-preview-marca-modelo").textContent = `${equipo.marca || ""} ${equipo.modelo || ""}`.trim() || "-";
      document.getElementById("servicio-preview-serie").textContent = equipo.serie || "S/N";
      document.getElementById("servicio-preview-categoria").textContent = equipo.categoria || "GENERAL";
      document.getElementById("servicio-preview-estado").textContent = equipo.estado || "Operativo";
      card.style.display = "grid";
    }

    // Cargar pauta preventiva por categoría
    this.renderServicioChecklist(equipo.categoria || "GENERAL");
  },

  renderServicioChecklist(categoria) {
    this.servicioCurrentCategory = categoria;
    const cat = categoria ? categoria.toUpperCase() : "GENERAL";
    const items = this.pautasPorCategoria[cat] || this.pautasPorCategoria["GENERAL"] || [];

    const badge = document.getElementById("servicio-checklist-category-badge");
    if (badge) {
      badge.textContent = cat;
      badge.className = "badge badge-primary";
    }

    const hint = document.getElementById("servicio-checklist-count-hint");
    if (hint) {
      hint.textContent = `${items.length} puntos técnicos verificados`;
    }

    const container = document.getElementById("servicio-checklist-container");
    if (!container) return;

    container.innerHTML = "";
    this.servicioChecklistValues = {};

    items.forEach((item, idx) => {
      this.servicioChecklistValues[item] = "OK";

      const div = document.createElement("div");
      div.className = "checklist-item checked-ok";

      div.innerHTML = `
        <label class="custom-checkbox" style="flex: 1; cursor: pointer;">
          <input type="checkbox" id="chk-srv-${idx}" checked>
          <span class="chk-label" style="font-size: 0.8rem; font-weight: 500;">${item}</span>
        </label>
        <span class="chk-status" id="chk-srv-status-${idx}" style="font-size: 0.72rem; color: var(--success); font-weight: 600;">OK</span>
      `;

      const inputChk = div.querySelector(`#chk-srv-${idx}`);
      const statusSpan = div.querySelector(`#chk-srv-status-${idx}`);

      inputChk.addEventListener("change", (e) => {
        if (e.target.checked) {
          this.servicioChecklistValues[item] = "OK";
          div.className = "checklist-item checked-ok";
          statusSpan.textContent = "OK";
          statusSpan.style.color = "var(--success)";
        } else {
          this.servicioChecklistValues[item] = "NO_CONFORME";
          div.className = "checklist-item checked-nok";
          statusSpan.textContent = "OBSERVADO";
          statusSpan.style.color = "var(--danger)";
        }
      });

      container.appendChild(div);
    });
  },

  renderPlaceholderServicioChecklist() {
    this.servicioCurrentCategory = null;
    this.servicioChecklistValues = {};

    const badge = document.getElementById("servicio-checklist-category-badge");
    if (badge) {
      badge.textContent = "Sin equipo seleccionado";
      badge.className = "badge";
    }

    const hint = document.getElementById("servicio-checklist-count-hint");
    if (hint) hint.textContent = "";

    const container = document.getElementById("servicio-checklist-container");
    if (container) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 1rem; text-align: center; color: var(--text-tertiary); font-size: 0.8rem; background: var(--surface-secondary); border-radius: var(--radius-md);">
          Busca y selecciona un equipo para cargar automáticamente su pauta técnica preventiva.
        </div>
      `;
    }
  },

  clearServicioSignature() {
    if (this.servicioSignaturePad) {
      this.servicioSignaturePad.clear();
    }
  },

  resetChequeoServicioForm() {
    this.servicioSelectedEquipment = null;
    const input = document.getElementById("input-servicio-equipo-search");
    if (input) input.value = "";

    const card = document.getElementById("servicio-selected-equipment-card");
    if (card) card.style.display = "none";

    const obs = document.getElementById("input-servicio-obs");
    if (obs) obs.value = "";

    this.renderPlaceholderServicioChecklist();

    if (this.servicioPhotoManager) {
      this.servicioPhotoManager.clearAll();
    }
  },

  addEquipmentToServicioBatch(e) {
    e.preventDefault();

    const selectServicio = document.getElementById("select-servicio-clinico");
    const unidad = selectServicio ? selectServicio.value.trim() : "";
    if (!unidad) {
      this.showToast("Por favor selecciona primero el Servicio Clínico en la parte superior.", "error");
      if (selectServicio) selectServicio.focus();
      return;
    }

    if (!this.servicioSelectedEquipment) {
      this.showToast("Por favor busca y selecciona el equipo médico a inspeccionar.", "error");
      const searchInput = document.getElementById("input-servicio-equipo-search");
      if (searchInput) searchInput.focus();
      return;
    }

    const fotos = this.servicioPhotoManager ? this.servicioPhotoManager.getPhotos().filter(Boolean) : [];
    if (fotos.length < 2) {
      const confirmOk = confirm(
        `Has adjuntado ${fotos.length} de 2 fotografías para este equipo.\n\n¿Deseas agregarlo a la revisión con las fotos actuales?`
      );
      if (!confirmOk) return;
    }

    const estadoEquipo = document.getElementById("select-servicio-estado-equipo") ? document.getElementById("select-servicio-estado-equipo").value : "Operativo";
    const condicion = document.getElementById("select-servicio-condicion") ? document.getElementById("select-servicio-condicion").value : "Conforme";
    const obsInput = document.getElementById("input-servicio-obs") ? document.getElementById("input-servicio-obs").value.trim() : "";

    const item = {
      id_lote: "item_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      id_equipo: this.servicioSelectedEquipment.id_equipo || null,
      nombre: this.servicioSelectedEquipment.nombre,
      marca: this.servicioSelectedEquipment.marca || "",
      modelo: this.servicioSelectedEquipment.modelo || "",
      serie: this.servicioSelectedEquipment.serie || "S/N",
      categoria: this.servicioSelectedEquipment.categoria || "GENERAL",
      estado: estadoEquipo,
      condicion: condicion,
      puntos_control: { ...this.servicioChecklistValues },
      observaciones: obsInput,
      fotos: [...fotos],
      timestamp: new Date().toISOString()
    };

    this.servicioBatchEquipos.push(item);
    this.showToast(`✅ Equipo "${item.nombre}" agregado a la revisión (${this.servicioBatchEquipos.length} en total)`, "success");

    // Limpiar formulario para chequear otro equipo
    this.resetChequeoServicioForm();
    this.renderServicioBatchUI();
  },

  removeEquipmentFromServicioBatch(index) {
    if (index >= 0 && index < this.servicioBatchEquipos.length) {
      const removed = this.servicioBatchEquipos.splice(index, 1);
      this.showToast(`Equipo "${removed[0].nombre}" eliminado de la revisión.`, "info");
      this.renderServicioBatchUI();
    }
  },

  renderServicioBatchUI() {
    const counterPill = document.getElementById("servicio-counter-pill");
    const counterText = document.getElementById("servicio-counter-text");
    const batchCountSpan = document.getElementById("servicio-batch-count");
    const statusHint = document.getElementById("servicio-batch-status-hint");
    const batchListContainer = document.getElementById("servicio-batch-list");

    const count = this.servicioBatchEquipos.length;
    if (batchCountSpan) batchCountSpan.textContent = count;

    if (counterPill && counterText) {
      if (this.selectedServicioClinico) {
        counterPill.style.display = "inline-flex";
        counterText.textContent = `${count} equipo(s) en revisión de ${this.selectedServicioClinico}`;
      } else {
        counterPill.style.display = "none";
      }
    }

    if (statusHint) {
      statusHint.textContent = count > 0 
        ? `${count} equipo(s) listos para guardado general y reporte oficial` 
        : "Agrega equipos para incluirlos en el reporte consolidado";
    }

    if (batchListContainer) {
      if (count === 0) {
        batchListContainer.innerHTML = `
          <div style="text-align: center; padding: 2rem 1rem; color: var(--text-tertiary); background: var(--surface-secondary); border-radius: var(--radius-md);">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 0.5rem; opacity: 0.6;"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            <p style="font-size: 0.88rem; font-weight: 500; margin: 0;">Aún no has agregado equipos a esta revisión</p>
            <p style="font-size: 0.75rem; margin: 4px 0 0 0;">Usa el formulario superior para inspeccionar y agregar equipos uno a uno.</p>
          </div>
        `;
      } else {
        batchListContainer.innerHTML = "";
        this.servicioBatchEquipos.forEach((eq, idx) => {
          const card = document.createElement("div");
          card.className = "batch-item-card";

          const badgeState = eq.estado === "Operativo" ? "badge-success" : (eq.estado === "En Mantención" ? "badge-warning" : "badge-secondary");
          const infoMarcaModelo = [eq.marca, eq.modelo].filter(Boolean).join(" - ");

          let thumbsHtml = "";
          if (eq.fotos && eq.fotos.length > 0) {
            thumbsHtml = `<div class="batch-item-thumbs">` + 
              eq.fotos.map((f, fIdx) => `<img src="${f}" class="batch-thumb-img" title="Foto ${fIdx + 1}: ${eq.nombre}" alt="Foto">`).join("") +
              `</div>`;
          } else {
            thumbsHtml = `<span style="font-size: 0.7rem; color: var(--text-tertiary);">Sin fotos</span>`;
          }

          card.innerHTML = `
            <div class="batch-item-info">
              <div class="batch-item-num">#${idx + 1}</div>
              <div class="batch-item-details">
                <h4>${eq.nombre}</h4>
                <p>
                  <span>${infoMarcaModelo || "Sin marca/modelo"}</span> • 
                  <code style="font-family: var(--font-mono); color: var(--primary);">S/N: ${eq.serie}</code> • 
                  <span class="badge" style="font-size: 0.65rem;">${eq.categoria}</span>
                </p>
                <div style="display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap;">
                  <span class="badge ${badgeState}">${eq.estado}</span>
                  <span class="badge" style="font-size: 0.68rem;">Condición: ${eq.condicion}</span>
                  ${eq.observaciones ? `<span style="font-size: 0.72rem; color: var(--text-secondary); max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">"${eq.observaciones}"</span>` : ""}
                </div>
              </div>
            </div>

            <div style="display: flex; align-items: center; gap: 0.85rem;">
              ${thumbsHtml}
              <button type="button" class="btn btn-outline btn-xs" onclick="app.removeEquipmentFromServicioBatch(${idx})" style="color: var(--danger); border-color: var(--border-subtle); display: inline-flex; align-items: center; gap: 4px;" title="Quitar equipo de la revisión">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                Quitar
              </button>
            </div>
          `;

          batchListContainer.appendChild(card);
        });
      }
    }

    // Inicializar o ajustar resolución del canvas de firma
    if (this.servicioSignaturePad) {
      setTimeout(() => this.servicioSignaturePad.initCanvas(), 60);
    }
  },

  async submitGeneralServicioRevision() {
    const selectServicio = document.getElementById("select-servicio-clinico");
    const unidad = selectServicio ? selectServicio.value.trim() : "";

    if (!unidad) {
      this.showToast("Por favor selecciona el Servicio Clínico en la parte superior.", "error");
      if (selectServicio) selectServicio.focus();
      return;
    }

    if (!this.servicioBatchEquipos || this.servicioBatchEquipos.length === 0) {
      this.showToast("Debes inspeccionar y agregar al menos un equipo antes de finalizar la revisión general.", "warning");
      const inputSearch = document.getElementById("input-servicio-equipo-search");
      if (inputSearch) inputSearch.focus();
      return;
    }

    if (!this.servicioSignaturePad || this.servicioSignaturePad.isEmpty()) {
      this.showToast("Por favor dibuja la firma digital antes de finalizar la revisión.", "error");
      return;
    }

    const btnSubmit = document.getElementById("btn-submit-general-revision");
    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        <span>Guardando Revisión y Generando Reporte...</span>
      `;
    }

    try {
      const firmaData = this.servicioSignaturePad.getSignatureData();
      const firmaNombre = document.getElementById("input-servicio-firma-nombre") ? document.getElementById("input-servicio-firma-nombre").value.trim() : "";
      const obsGeneral = document.getElementById("input-servicio-obs-general") ? document.getElementById("input-servicio-obs-general").value.trim() : "";
      const batchId = "REV-" + Date.now();
      const tecnicoNombre = this.currentUser ? this.currentUser.nombre : "Técnico EEMM";
      const fechaNow = new Date().toISOString();

      // Guardar cada equipo del lote en la base de datos o cola offline
      let savedCount = 0;
      for (const eq of this.servicioBatchEquipos) {
        const fullObs = `[Revisión Servicio: ${unidad}] [Lote: ${batchId}] [Condición: ${eq.condicion}] ${eq.observaciones} ${obsGeneral ? `(Nota General: ${obsGeneral})` : ""}`.trim();
        
        const payload = {
          id_equipo: eq.id_equipo || null,
          nombre_equipo: eq.nombre,
          marca: eq.marca || "",
          modelo: eq.modelo || "",
          serie: eq.serie || "S/N",
          unidad: unidad,
          categoria: eq.categoria || "GENERAL",
          respuestas: eq.puntos_control,
          obs: fullObs,
          fotos: eq.fotos || [],
          firma: firmaData,
          firma_nombre: firmaNombre || tecnicoNombre,
          fecha: eq.timestamp || fechaNow
        };

        const extraInfo = {
          equipo: payload.nombre_equipo,
          serie: payload.serie,
          unidad: payload.unidad,
          categoria: payload.categoria,
          usuario: tecnicoNombre,
          fecha: payload.fecha,
          fotosCount: (payload.fotos || []).length,
          hasFirma: !!firmaData
        };

        if (window.OfflineManager && !window.OfflineManager.isOnline) {
          await window.OfflineManager.queueRequest("chequeo", "/api/chequeos", "POST", payload, extraInfo);
          savedCount++;
        } else {
          try {
            const res = await fetch("/api/chequeos", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload)
            });
            if (res.ok) savedCount++;
          } catch (netErr) {
            if (window.OfflineManager) {
              await window.OfflineManager.queueRequest("chequeo", "/api/chequeos", "POST", payload, extraInfo);
              savedCount++;
            }
          }
        }
      }

      // Preparar objeto de reporte consolidado (Folio estrictamente numérico)
      const now = new Date();
      const folioGen = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
      const reporteConsolidado = {
        folio: folioGen,
        batch_id: folioGen,
        unidad: unidad,
        fecha: fechaNow,
        usuario: tecnicoNombre,
        tecnico: tecnicoNombre,
        supervisor: firmaNombre || "Responsable de Servicio",
        obs_general: obsGeneral,
        firma: firmaData,
        firma_nombre: firmaNombre || tecnicoNombre,
        total_equipos: this.servicioBatchEquipos.length,
        equipos: [...this.servicioBatchEquipos]
      };

      // Registrar la revisión consolidada en el servidor (o caché local si offline)
      try {
        const revRes = await fetch("/api/revisiones-servicio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reporteConsolidado)
        });
        if (revRes.ok) {
          const revJson = await revRes.json();
          if (revJson && revJson.id_revision) {
            reporteConsolidado.id_revision = revJson.id_revision;
            reporteConsolidado.folio = revJson.folio || folioGen;
          }
        } else {
          console.warn("Respuesta no exitosa al registrar revisión de servicio:", revRes.status);
        }
      } catch (revErr) {
        console.warn("Modo sin conexión: guardando revisión consolidada en caché local", revErr);
      }

      // Guardar copia local para consulta offline inmediata
      try {
        const localRevs = JSON.parse(localStorage.getItem("local_revisiones_servicio") || "[]");
        localRevs.unshift(reporteConsolidado);
        localStorage.setItem("local_revisiones_servicio", JSON.stringify(localRevs.slice(0, 100)));
      } catch (e) {}

      this.showToast(`¡Revisión de ${unidad} guardada con éxito! Se registraron ${this.servicioBatchEquipos.length} equipos.`, "success");

      // Abrir reporte consolidado
      this.openServicioReporteModal(reporteConsolidado);

      // Reiniciar lote para la siguiente revisión
      this.servicioBatchEquipos = [];
      if (document.getElementById("input-servicio-obs-general")) document.getElementById("input-servicio-obs-general").value = "";
      if (document.getElementById("input-servicio-firma-nombre")) document.getElementById("input-servicio-firma-nombre").value = "";
      this.clearServicioSignature();
      this.renderServicioBatchUI();

    } catch (err) {
      console.error("Error al finalizar revisión general:", err);
      this.showToast(err.message || "Error al procesar el guardado general", "error");
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
          <span>Finalizar Revisión General y Generar Reporte</span>
        `;
      }
    }
  },

  openServicioReporteModal(reporte) {
    const modal = document.getElementById("modal-reporte-servicio");
    if (!modal) return;

    // Metadatos
    const metaContainer = document.getElementById("reporte-meta-container");
    if (metaContainer) {
      const fechaFormat = new Date(reporte.fecha).toLocaleString("es-CL", { dateStyle: "long", timeStyle: "short" });
      const rawFolio = String(reporte.folio || reporte.batch_id || reporte.id_revision || "");
      const numericFolio = rawFolio.replace(/\D/g, "") || String(Date.now());
      metaContainer.innerHTML = `
        <div class="reporte-meta-item">
          <label>Servicio Clínico</label>
          <span>${reporte.unidad}</span>
        </div>
        <div class="reporte-meta-item">
          <label>Fecha y Hora</label>
          <span>${fechaFormat}</span>
        </div>
        <div class="reporte-meta-item">
          <label>Técnico Inspector EEMM</label>
          <span>${reporte.tecnico}</span>
        </div>
        <div class="reporte-meta-item">
          <label>Recepción / Supervisor</label>
          <span>${reporte.supervisor || "Personal de Turno"}</span>
        </div>
        <div class="reporte-meta-item">
          <label>FOLIO Nº</label>
          <code style="font-family: var(--font-mono); font-weight: 700; color: #0f172a; font-size: 0.95rem;">${numericFolio}</code>
        </div>
      `;
    }

    // KPIs de Estados
    const kpiContainer = document.getElementById("reporte-kpi-container");
    if (kpiContainer) {
      const total = reporte.equipos.length;
      const operativos = reporte.equipos.filter((e) => e.estado === "Operativo").length;
      const mantencion = reporte.equipos.filter((e) => e.estado === "En Mantención").length;
      const otros = total - operativos - mantencion;

      kpiContainer.innerHTML = `
        <div class="servicio-stats-pill" style="border-color: #0f172a; color: #0f172a;">
          <strong>Total Equipos:</strong> <span>${total}</span>
        </div>
        <div class="servicio-stats-pill" style="border-color: var(--success); color: var(--success);">
          <strong>Operativos:</strong> <span>${operativos}</span>
        </div>
        ${mantencion > 0 ? `
        <div class="servicio-stats-pill" style="border-color: var(--warning); color: var(--warning);">
          <strong>En Mantención:</strong> <span>${mantencion}</span>
        </div>` : ""}
        ${otros > 0 ? `
        <div class="servicio-stats-pill" style="border-color: var(--danger); color: var(--danger);">
          <strong>Otros / Fuera de Servicio:</strong> <span>${otros}</span>
        </div>` : ""}
      `;
    }

    // Equipos con fotos
    const eqContainer = document.getElementById("reporte-equipos-container");
    if (eqContainer) {
      eqContainer.innerHTML = "";
      reporte.equipos.forEach((eq, idx) => {
        const div = document.createElement("div");
        div.className = "reporte-equipment-row";

        const infoMarcaModelo = [eq.marca, eq.modelo].filter(Boolean).join(" - ");
        const badgeClass = eq.estado === "Operativo" ? "badge-success" : (eq.estado === "En Mantención" ? "badge-warning" : "badge-secondary");

        let photosHtml = "";
        if (eq.fotos && eq.fotos.length > 0) {
          photosHtml = `<div class="reporte-photos-flex">` +
            eq.fotos.map((f, pIdx) => `
              <div class="reporte-photo-box">
                <img src="${f}" alt="Foto ${pIdx + 1}">
                <span>${pIdx === 0 ? "Foto 1: Vista Frontal / General" : "Foto 2: Placa / Detalle Serie"}</span>
              </div>
            `).join("") +
            `</div>`;
        } else {
          photosHtml = `<p style="font-size: 0.75rem; color: #64748b; margin-top: 0.5rem; font-style: italic;">Sin fotografías adjuntas para este equipo.</p>`;
        }

        // Puntos no conformes si existieran
        let nokItems = [];
        if (eq.puntos_control) {
          for (let p in eq.puntos_control) {
            if (eq.puntos_control[p] === "NO_CONFORME") nokItems.push(p);
          }
        }

        div.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem;">
            <div>
              <h4 style="font-size: 0.95rem; font-weight: 700; margin: 0 0 2px 0;">#${idx + 1} - ${eq.nombre}</h4>
              <p style="font-size: 0.78rem; color: #64748b; margin: 0;">
                ${infoMarcaModelo || "Sin marca/modelo"} • <code style="font-family: var(--font-mono); font-weight: 600;">S/N: ${eq.serie}</code> • Categoría: ${eq.categoria}
              </p>
            </div>
            <div style="display: flex; gap: 0.4rem; align-items: center;">
              <span class="badge ${badgeClass}">${eq.estado}</span>
              <span class="badge" style="font-size: 0.7rem;">${eq.condicion}</span>
            </div>
          </div>

          ${eq.observaciones ? `<p style="font-size: 0.8rem; margin: 0.4rem 0 0 0; background: rgba(241, 245, 249, 0.6); padding: 0.4rem 0.65rem; border-radius: 4px;"><strong>Observaciones:</strong> ${eq.observaciones}</p>` : ""}
          ${nokItems.length > 0 ? `<p style="font-size: 0.78rem; color: var(--danger); margin: 0.35rem 0 0 0;"><strong>⚠️ Puntos Observados:</strong> ${nokItems.join(", ")}</p>` : ""}

          ${photosHtml}
        `;

        eqContainer.appendChild(div);
      });
    }

    // Firma Estampada
    const firmaBox = document.getElementById("reporte-firma-img-box");
    if (firmaBox) {
      if (reporte.firma) {
        firmaBox.innerHTML = `<img src="${reporte.firma}" alt="Firma Digital">`;
      } else {
        firmaBox.innerHTML = `<span style="font-size: 0.75rem; color: #64748b;">Firma Digital Registrada</span>`;
      }
    }

    const nombreLabel = document.getElementById("reporte-firma-nombre-label");
    if (nombreLabel) {
      nombreLabel.textContent = reporte.supervisor ? `${reporte.supervisor} / ${reporte.tecnico}` : reporte.tecnico;
    }

    const fechaLabel = document.getElementById("reporte-firma-fecha-label");
    if (fechaLabel) {
      fechaLabel.textContent = `Validación Digital Oficial EEMM · ${new Date(reporte.fecha).toLocaleDateString("es-CL")}`;
    }

    this.currentActiveServicioReporte = reporte;
    modal.style.display = "flex";
    modal.classList.add("active");
  },

  closeServicioReporteModal() {
    const modal = document.getElementById("modal-reporte-servicio");
    if (modal) {
      modal.style.display = "none";
      modal.classList.remove("active");
    }
  },

  printServicioReporte() {
    this.openCurrentServicioPdf();
  },

  /* ==========================================================================
     MOTOR UNIVERSAL DE VISUALIZACIÓN Y DESCARGA DE PDF (MÓVIL, NATIVO Y WEB)
     ========================================================================== */

  async openPdfDocument(url, filename, fallbackData = null) {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const hasAndroidBridge = !!(window.AndroidBridge && typeof window.AndroidBridge.openPdfBase64 === "function");

    this.showToast("Abriendo visor de PDF...", "info");

    let inlineUrl = url.replace(/([?&])download=[^&]+(&|$)/g, '$1').replace(/[?&]$/, '');
    inlineUrl += (inlineUrl.includes("?") ? "&" : "?") + "download=false";

    // 1. APLICACIÓN NATIVA ANDROID (APK):
    // Usa el visor nativo de PDF de Android (Google Drive PDF Viewer, Adobe Reader, Samsung Notes, etc.)
    if (hasAndroidBridge) {
      try {
        let res = await fetch(inlineUrl);
        if (!res.ok && fallbackData) {
          res = await fetch("/api/revisiones-servicio/pdf-preview?download=false", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fallbackData)
          });
        }
        if (res.ok) {
          const blob = await res.blob();
          const reader = new FileReader();
          reader.onloadend = () => {
            try {
              window.AndroidBridge.openPdfBase64(reader.result, filename);
            } catch (err) {
              console.warn("Error en openPdfBase64:", err);
              if (typeof window.AndroidBridge.downloadPdf === "function") {
                const absUrl = new URL(inlineUrl, window.location.origin).href;
                window.AndroidBridge.downloadPdf(absUrl, filename);
              }
            }
          };
          reader.readAsDataURL(blob);
          return;
        } else {
          let errDetail = "No se pudo obtener el PDF del servidor";
          try {
            const j = await res.json();
            if (j && j.detail) errDetail = j.detail;
          } catch (_) {}
          this.showToast("Error al abrir PDF: " + errDetail, "error");
          return;
        }
      } catch (bridgeErr) {
        console.warn("Fallo con AndroidBridge openPdfBase64:", bridgeErr);
      }
    }

    // 2. EN NAVEGADORES WEB (MÓVIL O ESCRITORIO):
    try {
      let res = await fetch(inlineUrl);
      if (!res.ok && fallbackData) {
        res = await fetch("/api/revisiones-servicio/pdf-preview?download=false", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fallbackData)
        });
      }

      if (res.ok) {
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const win = window.open(blobUrl, "_blank");
        if (!win || win.closed || typeof win.closed === "undefined") {
          window.location.href = inlineUrl;
        } else {
          this.showToast("Informe abierto en visor PDF", "success");
        }
        setTimeout(() => {
          try { window.URL.revokeObjectURL(blobUrl); } catch (_) {}
        }, 60000);
        return;
      }
    } catch (err) {
      console.warn("Fetch de PDF falló, usando redirección directa:", err);
    }

    if (isMobile) {
      window.location.href = inlineUrl;
    } else {
      window.open(inlineUrl, "_blank");
    }
  },

  async handlePdfDownloadOrView(url, filename, fallbackData = null) {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const hasAndroidBridge = !!(window.AndroidBridge && typeof window.AndroidBridge.downloadPdf === "function");

    this.showToast("Descargando reporte oficial PDF...", "info");

    let downloadUrl = url;
    if (!downloadUrl.includes("download=")) {
      downloadUrl += (downloadUrl.includes("?") ? "&" : "?") + "download=true";
    }

    // 1. SI ESTAMOS EN LA APLICACIÓN NATIVA ANDROID (APK):
    if (hasAndroidBridge) {
      try {
        const absoluteUrl = new URL(downloadUrl, window.location.origin).href;
        window.AndroidBridge.downloadPdf(absoluteUrl, filename);
        this.showToast("Descargando PDF en tu teléfono...", "success");
        return;
      } catch (bridgeErr) {
        console.warn("AndroidBridge downloadPdf falló, intentando método alternativo:", bridgeErr);
      }
    }

    // 2. EN NAVEGADORES MÓVILES:
    if (isMobile) {
      try {
        window.location.href = downloadUrl;
        this.showToast("Descargando archivo PDF en tu teléfono...", "success");
        return;
      } catch (mobErr) {
        console.warn("Redirección móvil falló, intentando fetch:", mobErr);
      }
    }

    // 3. EN ESCRITORIO O FALLBACK:
    try {
      let res = await fetch(downloadUrl);
      if (!res.ok && fallbackData) {
        res = await fetch("/api/revisiones-servicio/pdf-preview?download=true", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fallbackData)
        });
      }

      if (!res.ok) {
        let errDetail = "No se pudo obtener el PDF del servidor";
        try {
          const j = await res.json();
          if (j && j.detail) errDetail = j.detail;
        } catch (_) {}
        throw new Error(errDetail);
      }

      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = blobUrl;
      a.download = filename || "Reporte_EEMM.pdf";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch (_) {}
      }, 4000);
      this.showToast("PDF descargado correctamente", "success");
    } catch (err) {
      console.error("Error al descargar PDF:", err);
      if (isMobile) {
        window.location.href = downloadUrl;
      } else {
        this.showToast("Error al obtener PDF: " + (err.message || "Servidor no disponible"), "error");
      }
    }
  },

  async _resolveServicioPdfParams(idOrFolio, filename) {
    const rawId = String(idOrFolio || "").trim();
    const cleanNum = rawId.replace(/\D/g, "");
    const fn = filename || `Reporte_Servicio_${cleanNum || rawId}.pdf`;

    let localItem = null;
    if (this.currentActiveServicioReporte) {
      const cur = this.currentActiveServicioReporte;
      const curId = String(cur.id_revision || "");
      const curFolio = String(cur.folio || cur.batch_id || "");
      if (curId === rawId || curFolio === rawId || curFolio.replace(/\D/g, "") === cleanNum) {
        localItem = cur;
      }
    }
    if (!localItem && Array.isArray(this.historialServiciosData)) {
      localItem = this.historialServiciosData.find(d => {
        const dId = String(d.id_revision || "");
        const dFolio = String(d.folio || d.batch_id || "");
        return dId === rawId || dFolio === rawId || dFolio.replace(/\D/g, "") === cleanNum;
      });
    }
    if (!localItem) {
      try {
        const localRevs = JSON.parse(localStorage.getItem("local_revisiones_servicio") || "[]");
        localItem = localRevs.find(d => {
          const dId = String(d.id_revision || "");
          const dFolio = String(d.folio || d.batch_id || "");
          return dId === rawId || dFolio === rawId || dFolio.replace(/\D/g, "") === cleanNum;
        });
      } catch (_) {}
    }

    if (localItem && !localItem.id_revision) {
      try {
        const syncRes = await fetch("/api/revisiones-servicio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(localItem)
        });
        if (syncRes.ok) {
          const syncJson = await syncRes.json();
          if (syncJson && syncJson.id_revision) {
            localItem.id_revision = syncJson.id_revision;
            if (syncJson.folio) localItem.folio = syncJson.folio;
            try {
              const lrs = JSON.parse(localStorage.getItem("local_revisiones_servicio") || "[]");
              const idx = lrs.findIndex(x => (x.folio || x.batch_id) === (localItem.folio || localItem.batch_id));
              if (idx !== -1) {
                lrs[idx] = localItem;
                localStorage.setItem("local_revisiones_servicio", JSON.stringify(lrs));
              }
            } catch (_) {}
          }
        }
      } catch (_) {}
    }

    const targetKey = (localItem && localItem.id_revision) ? localItem.id_revision : (cleanNum || rawId);
    return { targetKey, fn, localItem };
  },

  async openCurrentServicioPdf() {
    if (!this.currentActiveServicioReporte) {
      this.showToast("No hay reporte de servicio seleccionado", "warning");
      return;
    }
    const r = this.currentActiveServicioReporte;
    const rawFolio = String(r.folio || r.batch_id || r.id_revision || "");
    const numFolio = rawFolio.replace(/\D/g, "") || String(Date.now());
    const uniClean = (r.unidad || "GENERAL").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Reporte_Servicio_${numFolio}_${uniClean}.pdf`;
    const idOrFolio = r.id_revision || r.folio || r.batch_id || numFolio;
    await this.openServicioPdf(idOrFolio, filename);
  },

  async downloadCurrentServicioPdf() {
    if (!this.currentActiveServicioReporte) {
      this.showToast("No hay reporte de servicio seleccionado", "warning");
      return;
    }
    const r = this.currentActiveServicioReporte;
    const rawFolio = String(r.folio || r.batch_id || r.id_revision || "");
    const numFolio = rawFolio.replace(/\D/g, "") || String(Date.now());
    const uniClean = (r.unidad || "GENERAL").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Reporte_Servicio_${numFolio}_${uniClean}.pdf`;
    const idOrFolio = r.id_revision || r.folio || r.batch_id || numFolio;
    await this.downloadServicioPdf(idOrFolio, filename);
  },

  async openServicioPdf(idOrFolio, filename) {
    const { targetKey, fn, localItem } = await this._resolveServicioPdfParams(idOrFolio, filename);
    await this.openPdfDocument(`/api/revisiones-servicio/${targetKey}/pdf`, fn, localItem);
  },

  async downloadServicioPdf(idOrFolio, filename) {
    const { targetKey, fn, localItem } = await this._resolveServicioPdfParams(idOrFolio, filename);
    await this.handlePdfDownloadOrView(`/api/revisiones-servicio/${targetKey}/pdf`, fn, localItem);
  },

  async openCurrentChequeoPdf() {
    if (!this.currentActiveChequeo) {
      this.showToast("No hay chequeo seleccionado", "warning");
      return;
    }
    const item = this.currentActiveChequeo;
    const numFolio = String(item.id_registro || "1").replace(/\D/g, "").padStart(6, "0");
    const serieClean = (item.serie || "SN").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Chequeo_EEMM_${numFolio}_${serieClean}.pdf`;
    await this.openChequeoPdf(item.id_registro, filename);
  },

  async downloadCurrentChequeoPdf() {
    if (!this.currentActiveChequeo) {
      this.showToast("No hay chequeo seleccionado", "warning");
      return;
    }
    const item = this.currentActiveChequeo;
    const numFolio = String(item.id_registro || "1").replace(/\D/g, "").padStart(6, "0");
    const serieClean = (item.serie || "SN").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Chequeo_EEMM_${numFolio}_${serieClean}.pdf`;
    await this.downloadChequeoPdf(item.id_registro, filename);
  },

  async openChequeoPdf(id, filename) {
    const rawId = String(id || "").trim();
    const cleanNum = rawId.replace(/\D/g, "");
    const fn = filename || `Chequeo_EEMM_${cleanNum || rawId}.pdf`;
    const targetKey = cleanNum || rawId;
    await this.openPdfDocument(`/api/chequeos/${targetKey}/pdf`, fn);
  },

  async downloadChequeoPdf(id, filename) {
    const rawId = String(id || "").trim();
    const cleanNum = rawId.replace(/\D/g, "");
    const fn = filename || `Chequeo_EEMM_${cleanNum || rawId}.pdf`;
    const targetKey = cleanNum || rawId;
    await this.handlePdfDownloadOrView(`/api/chequeos/${targetKey}/pdf`, fn);
  },

  async downloadPdf(url, filename) {
    await this.handlePdfDownloadOrView(url, filename);
  },

  /* ==========================================================================
     SUB-PESTAÑAS DE HISTORIAL (EQUIPOS vs SERVICIOS CLÍNICOS)
     ========================================================================== */

  switchHistorialTab(tab) {
    this.currentHistorialTab = tab;
    const btnEquipos = document.getElementById("btn-historial-subnav-equipos");
    const btnServicios = document.getElementById("btn-historial-subnav-servicios");
    const tabEquipos = document.getElementById("historial-tab-equipos");
    const tabServicios = document.getElementById("historial-tab-servicios");
    const mainTitle = document.getElementById("historial-main-title");
    const mainSubtitle = document.getElementById("historial-main-subtitle");

    if (tab === "servicios") {
      if (btnEquipos) btnEquipos.classList.remove("active");
      if (btnServicios) btnServicios.classList.add("active");
      if (tabEquipos) tabEquipos.style.display = "none";
      if (tabServicios) tabServicios.style.display = "block";
      if (mainTitle) mainTitle.textContent = "Historial de Revisiones por Servicio";
      if (mainSubtitle) mainSubtitle.textContent = "Informes consolidados y pautas preventivas por unidad médica";
      this.populateServiciosUnidadesFilter();
      this.loadHistorialServicios();
    } else {
      if (btnEquipos) btnEquipos.classList.add("active");
      if (btnServicios) btnServicios.classList.remove("active");
      if (tabEquipos) tabEquipos.style.display = "block";
      if (tabServicios) tabServicios.style.display = "none";
      if (mainTitle) mainTitle.textContent = "Historial de Chequeos";
      if (mainSubtitle) mainSubtitle.textContent = "Inspecciones preventivas realizadas y registradas";
      this.loadHistorial();
    }
  },

  refreshCurrentHistorialTab() {
    if (this.currentHistorialTab === "servicios") {
      this.loadHistorialServicios();
    } else {
      this.loadHistorial();
    }
  },

  populateServiciosUnidadesFilter() {
    const select = document.getElementById("filtro-historial-servicio-unidad");
    if (!select || select.options.length > 1) return;
    const unidades = this.serviciosClinicosOficiales || [];
    unidades.forEach(u => {
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = u;
      select.appendChild(opt);
    });
  },

  async loadHistorialServicios() {
    const tbody = document.getElementById("historial-servicios-tbody");
    if (!tbody) return;

    const qInput = document.getElementById("filtro-historial-servicio-query");
    const q = qInput ? qInput.value.trim().toLowerCase() : "";

    const uniEl = document.getElementById("filtro-historial-servicio-unidad");
    const unidad = uniEl ? uniEl.value : "";

    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
            <span>Cargando revisiones de servicio...</span>
          </div>
        </td>
      </tr>
    `;

    let data = [];
    try {
      let url = `/api/revisiones-servicio?limit=50`;
      if (q) url += `&q=${encodeURIComponent(q)}`;
      if (unidad) url += `&unidad=${encodeURIComponent(unidad)}`;

      const res = await fetch(url);
      if (res.ok) {
        data = await res.json();
        this.syncLocalRevisionesServicio();
      }
    } catch (err) {
      console.warn("Modo offline: buscando revisiones locales en localStorage", err);
    }

    // Combinar con revisiones en caché local si offline o no presentes
    try {
      const localRevs = JSON.parse(localStorage.getItem("local_revisiones_servicio") || "[]");
      if (localRevs.length > 0) {
        const existingFolios = new Set(data.map(d => d.folio));
        localRevs.forEach(lr => {
          if (!existingFolios.has(lr.folio) && !existingFolios.has(lr.batch_id)) {
            data.unshift(lr);
          }
        });
      }
    } catch (e) {}

    // Filtrar localmente si se está en modo offline
    if (q || unidad) {
      data = data.filter(item => {
        if (unidad && (item.unidad || "").toLowerCase() !== unidad.toLowerCase()) return false;
        if (q) {
          const matchFolio = (item.folio || item.batch_id || "").toLowerCase().includes(q);
          const matchUser = (item.usuario || "").toLowerCase().includes(q);
          const matchSup = (item.supervisor || "").toLowerCase().includes(q);
          const matchObs = (item.obs_general || "").toLowerCase().includes(q);
          if (!matchFolio && !matchUser && !matchSup && !matchObs) return false;
        }
        return true;
      });
    }

    this.historialServiciosData = data;

    if (data.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 2.5rem; color: var(--text-tertiary);">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin: 0 auto 0.5rem auto; opacity: 0.5; display: block;"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <p style="margin: 0; font-weight: 500;">No se encontraron revisiones por servicio registradas</p>
            <small style="color: var(--text-tertiary);">Realiza una revisión en "Chequeo por Servicio" para verla reflejada aquí</small>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = "";
    data.forEach(item => {
      const tr = document.createElement("tr");
      const rawFolio = String(item.folio || item.batch_id || item.id_revision || "");
      const numericFolio = rawFolio.replace(/\D/g, "") || String(item.id_revision || "000001").padStart(6, "0");
      const folioDisplay = `FOLIO Nº ${numericFolio}`;
      const searchKey = item.folio || item.batch_id || item.id_revision || numericFolio;
      const fechaFormatted = item.fecha ? new Date(item.fecha).toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" }) : "-";
      const countEquipos = item.total_equipos || (item.equipos ? item.equipos.length : 0);
      const hasFirma = !!(item.firma_data || item.firma);
      const idOrFolio = item.id_revision || item.folio || item.batch_id || numericFolio;

      tr.innerHTML = `
        <td>
          <code style="font-family: var(--font-mono); font-size: 0.78rem; font-weight: 700; color: #0f172a; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 2px 6px; border-radius: 4px;">${folioDisplay}</code>
        </td>
        <td style="font-size: 0.8rem; color: var(--text-secondary); white-space: nowrap;">${fechaFormatted}</td>
        <td>
          <span class="badge badge-secondary" style="font-size: 0.75rem;">${item.unidad || "General"}</span>
        </td>
        <td style="font-size: 0.82rem; font-weight: 500;">${item.usuario || "Técnico EEMM"}</td>
        <td style="font-size: 0.82rem; color: var(--text-secondary);">${item.supervisor || "Responsable"}</td>
        <td style="text-align: center;">
          <span class="badge" style="background: var(--bg-surface-hover); color: var(--text-primary); font-weight: 700;">${countEquipos} Eq.</span>
        </td>
        <td style="font-size: 0.78rem;">
          <span style="color: var(--success); font-weight: 600;">${item.resumen_estados || `${countEquipos} Operativos`}</span>
        </td>
        <td style="text-align: center;">
          ${hasFirma ? '<span title="Firma digital estampada" style="color: var(--success); font-size: 1rem;">✍️</span>' : '<span style="color: var(--text-tertiary); font-size: 0.75rem;">Sin firma</span>'}
        </td>
        <td class="col-actions" style="text-align: center;">
          <div style="display: inline-flex; gap: 0.35rem; align-items: center; justify-content: center;">
            <button type="button" class="btn btn-outline btn-sm" onclick="app.openServicioReporteFromHistorial('${searchKey}')" title="Ver informe y equipos">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              Ver Detalle
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="app.openServicioPdf('${idOrFolio}', 'Reporte_Servicio_${numericFolio}.pdf')" title="Abrir reporte oficial en formato PDF">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
              PDF
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  filterHistorialServiciosDebounced() {
    clearTimeout(this.debounceTimers.historialServicios);
    this.debounceTimers.historialServicios = setTimeout(() => this.loadHistorialServicios(), 300);
  },

  async openServicioReporteFromHistorial(folioOrId) {
    let item = (this.historialServiciosData || []).find(d => d.folio === folioOrId || d.batch_id === folioOrId || String(d.id_revision) === String(folioOrId));
    if (!item) {
      try {
        const res = await fetch(`/api/revisiones-servicio/${folioOrId}`);
        if (res.ok) item = await res.json();
      } catch (e) {
        console.error("Error al obtener detalle de revisión:", e);
      }
    }
    if (item) {
      const reporteConsolidado = {
        id_revision: item.id_revision,
        folio: item.folio || item.batch_id,
        batch_id: item.folio || item.batch_id,
        unidad: item.unidad,
        fecha: item.fecha,
        tecnico: item.usuario,
        supervisor: item.supervisor,
        obs_general: item.obs_general,
        firma: item.firma_data || item.firma,
        equipos: item.equipos || []
      };
      this.openServicioReporteModal(reporteConsolidado);
    } else {
      this.showToast("No se pudo cargar el detalle de la revisión seleccionada", "error");
    }
  },

  /* ==========================================================================
     HISTORIAL DE CHEQUEOS PREVENTIVOS
     ========================================================================== */
  async loadHistorial() {
    try {
      const qInput = document.getElementById("filtro-historial-query") || document.getElementById("filtro-historial-search");
      const q = qInput ? qInput.value.trim().toLowerCase() : "";

      const uniEl = document.getElementById("filtro-historial-unidad");
      const unidad = uniEl ? uniEl.value : "";

      // 1. Obtener chequeos guardados localmente aún no sincronizados
      const pendingItems = window.OfflineManager ? (await window.OfflineManager.getPendingItems("chequeo")) : [];

      // Filtrar pendientes según los filtros de búsqueda
      const filteredPending = pendingItems.filter((item) => {
        const ext = item.extra || {};
        if (unidad && ext.unidad !== unidad) return false;
        if (q) {
          const matchEquipo = (ext.nombre_equipo || "").toLowerCase().includes(q);
          const matchSerie = (ext.serie || "").toLowerCase().includes(q);
          const matchUser = (ext.usuario || "").toLowerCase().includes(q);
          if (!matchEquipo && !matchSerie && !matchUser) return false;
        }
        return true;
      });

      // 2. Obtener historial del servidor (si hay conexión)
      let serverData = [];
      let fetchFailed = false;
      try {
        let url = `/api/chequeos?limit=100`;
        if (q) url += `&q=${encodeURIComponent(q)}`;
        if (unidad) url += `&unidad=${encodeURIComponent(unidad)}`;

        const res = await fetch(url);
        if (res.ok) {
          serverData = await res.json();
          if (!q && !unidad && window.OfflineManager && Array.isArray(serverData) && serverData.length > 0) {
            window.OfflineManager.cacheData('last_historial', serverData);
          }
        } else {
          fetchFailed = true;
        }
      } catch (netErr) {
        fetchFailed = true;
        console.warn("[Historial] Modo sin conexión: mostrando datos locales");
        if (window.OfflineManager) {
          const cached = await window.OfflineManager.getCachedData('last_historial');
          if (Array.isArray(cached)) {
            serverData = cached;
            if (q || unidad) {
              serverData = serverData.filter((item) => {
                if (unidad && item.unidad !== unidad) return false;
                if (q) {
                  const matchEquipo = (item.nombre_equipo || "").toLowerCase().includes(q);
                  const matchSerie = (item.serie || "").toLowerCase().includes(q);
                  const matchUser = (item.usuario || "").toLowerCase().includes(q);
                  if (!matchEquipo && !matchSerie && !matchUser) return false;
                }
                return true;
              });
            }
          }
        }
      }

      const tbody = document.getElementById("historial-tbody");
      tbody.innerHTML = "";

      if (filteredPending.length === 0 && serverData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:1.5rem; color:var(--text-muted);">${fetchFailed ? "Sin conexión a Internet. No hay chequeos pendientes en este dispositivo." : "No se encontraron chequeos preventivos."}</td></tr>`;
        return;
      }

      // Renderizar primero los chequeos pendientes guardados localmente
      filteredPending.forEach((item) => {
        const ext = item.extra || {};
        const tr = document.createElement("tr");
        tr.style.backgroundColor = "rgba(245, 158, 11, 0.06)";

        const fotoCount = ext.fotosCount || (item.payload.fotos ? item.payload.fotos.filter(Boolean).length : 0);
        const fotoBadge = fotoCount > 0 
          ? `<span class="badge badge-success" title="${fotoCount} foto(s) guardadas localmente">📷 ${fotoCount}</span>`
          : `<span style="color:var(--text-tertiary); font-size:0.7rem;">Sin fotos</span>`;

        const firmaBadge = ext.hasFirma || item.payload.firma
          ? `<span class="badge badge-tecnico" title="Firma digital guardada localmente">✍️ Sí</span>`
          : `<span style="color:var(--text-tertiary); font-size:0.7rem;">Sin firma</span>`;

        let fechaFormatted = ext.fecha || item.createdAt.substring(0, 19).replace("T", " ");
        if (fechaFormatted.includes(" ")) {
          const parts = fechaFormatted.split(" ");
          fechaFormatted = `<div style="font-weight:600; font-size:0.78rem;">${parts[0]}</div><div style="font-size:0.7rem; color:var(--text-tertiary);">${parts[1]}</div>`;
        }

        tr.innerHTML = `
          <td>
            <span class="badge" style="background:rgba(245, 158, 11, 0.18); color:#d97706; border:1px solid rgba(245,158,11,0.4); font-size:0.68rem; font-weight:700;">
              🟡 Pendiente
            </span>
          </td>
          <td>${fechaFormatted}</td>
          <td><div style="font-weight: 500; font-size: 0.8rem;">${ext.usuario || "Técnico"}</div></td>
          <td>
            <div style="font-weight: 600; color: var(--text-primary); max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${ext.nombre_equipo}">
              ${ext.nombre_equipo || "Equipo"}
            </div>
            ${ext.categoria ? `<span style="font-size: 0.68rem; color: var(--text-tertiary); text-transform: uppercase;">${ext.categoria}</span>` : ""}
          </td>
          <td><code>${ext.serie || "-"}</code></td>
          <td>
            <span class="badge" style="background:var(--primary-subtle); color:var(--primary); font-size:0.72rem; max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:inline-block;" title="${ext.unidad || "-"}">
              ${ext.unidad || "-"}
            </span>
          </td>
          <td style="text-align: center;">
            <div style="display: flex; gap: 4px; justify-content: center; align-items: center;">
              ${fotoBadge}
              ${firmaBadge}
            </div>
          </td>
          <td class="col-actions">
            <div class="action-buttons-group">
              <button class="btn btn-primary btn-sm" onclick="app.manualSync()" style="gap:4px; font-size:0.72rem; padding:0.25rem 0.6rem;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                Subir
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });

      serverData.forEach((item) => {
        const tr = document.createElement("tr");

        // Contar fotos disponibles
        const fotoCount = [item.foto_1, item.foto_2, item.foto_3, item.foto_4].filter(Boolean).length;
        
        // Evidencia visual: fotos + firma en un espacio limpio
        const fotoBadge = fotoCount > 0 
          ? `<span class="badge badge-success" title="${fotoCount} foto(s) registrada(s)">📷 ${fotoCount}</span>`
          : `<span style="color:var(--text-tertiary); font-size:0.7rem;">Sin fotos</span>`;

        const firmaBadge = item.firma_data 
          ? `<span class="badge badge-tecnico" title="Firma digital guardada">✍️ Sí</span>`
          : `<span style="color:var(--text-tertiary); font-size:0.7rem;">Sin firma</span>`;

        // Formateo de fecha compacto: YYYY-MM-DD y hora sutil debajo
        let fechaFormatted = item.fecha || "";
        if (fechaFormatted.includes(" ")) {
          const parts = fechaFormatted.split(" ");
          fechaFormatted = `<div style="font-weight:600; font-size:0.78rem;">${parts[0]}</div><div style="font-size:0.7rem; color:var(--text-tertiary);">${parts[1]}</div>`;
        }

        const numericFolio = String(item.id_registro).replace(/\D/g, '').padStart(6, '0');
        tr.innerHTML = `
          <td><strong style="font-family: var(--font-mono); color: #0f172a;">${numericFolio}</strong></td>
          <td>${fechaFormatted}</td>
          <td>
            <div style="font-weight: 500; font-size: 0.8rem;">${item.usuario || "Técnico"}</div>
          </td>
          <td>
            <div style="font-weight: 600; color: var(--text-primary); max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${item.nombre_equipo}">
              ${item.nombre_equipo}
            </div>
            ${item.categoria ? `<span style="font-size: 0.68rem; color: var(--text-tertiary); text-transform: uppercase;">${item.categoria}</span>` : ""}
          </td>
          <td><code>${item.serie || "-"}</code></td>
          <td>
            <span class="badge badge-secondary" style="font-size:0.72rem; max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:inline-block;" title="${item.unidad || "-"}">
              ${item.unidad || "-"}
            </span>
          </td>
          <td style="text-align: center;">
            <div style="display: flex; gap: 4px; justify-content: center; align-items: center;">
              ${fotoBadge}
              ${firmaBadge}
            </div>
          </td>
          <td class="col-actions">
            <div class="action-buttons-group">
              <button class="btn btn-outline btn-sm" onclick="app.openDetailModal(${item.id_registro})" title="Ver ficha técnica completa">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                Ver Ficha
              </button>
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openChequeoPdf(${item.id_registro}, 'Chequeo_EEMM_${numericFolio}.pdf')" title="Abrir informe oficial en formato PDF">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
                PDF
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error("Error cargando historial:", e);
    }
  },

  filterHistorialDebounced() {
    clearTimeout(this.debounceTimers.historial);
    this.debounceTimers.historial = setTimeout(() => this.loadHistorial(), 300);
  },

  async openDetailModal(id) {
    try {
      const res = await fetch(`/api/chequeos/${id}`);
      const item = await res.json();
      this.currentActiveChequeo = item;

      const folioNum = String(item.id_registro).replace(/\D/g, '').padStart(6, '0');
      document.getElementById("modal-title").textContent = `FOLIO Nº ${folioNum}`;

      const body = document.getElementById("modal-body");

      // Galería de Fotos (hasta 4)
      const fotosDisponibles = [item.foto_1, item.foto_2, item.foto_3, item.foto_4].filter(Boolean);
      let fotosHtml = "";
      if (fotosDisponibles.length > 0) {
        fotosHtml = `
          <div style="margin-top:1rem;">
            <h4 style="font-size:0.9rem; font-weight:600; margin-bottom:0.5rem;">Registro Fotográfico (${fotosDisponibles.length} fotos):</h4>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:0.5rem;">
              ${fotosDisponibles.map((f, i) => `
                <a href="${f}" target="_blank" title="Ver imagen ampliada" style="border-radius:var(--radius-sm); overflow:hidden; border:1px solid var(--border-color); display:block;">
                  <img src="${f}" style="width:100%; height:100px; object-fit:cover; display:block;" alt="Foto ${i+1}">
                </a>
              `).join("")}
            </div>
          </div>
        `;
      } else {
        fotosHtml = `<p style="font-size:0.8rem; color:var(--text-muted); margin-top:0.5rem;">Sin fotografías adjuntas.</p>`;
      }

      // Firma
      let firmaHtml = "";
      if (item.firma_data) {
        firmaHtml = `
          <div style="margin-top:1rem;">
            <h4 style="font-size:0.9rem; font-weight:600; margin-bottom:0.3rem;">Firma de Recepción:</h4>
            <div style="background:#ffffff; border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:0.5rem; display:inline-block;">
              <img src="${item.firma_data}" style="max-height:80px; display:block;" alt="Firma">
            </div>
            ${item.firma_nombre ? `<p style="font-size:0.75rem; color:var(--text-muted); margin-top:4px;">Firmante: <strong>${item.firma_nombre}</strong></p>` : ""}
          </div>
        `;
      }

      // Renderizar puntos de control formateados
      let respuestasHtml = "";
      if (item.respuestas) {
        const parts = item.respuestas.split(" | ");
        respuestasHtml = `
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:0.4rem; margin-top:0.4rem;">
            ${parts.map((p) => {
              const colonIdx = p.indexOf(":");
              let lbl = p;
              let val = "OK";
              if (colonIdx !== -1) {
                lbl = p.substring(0, colonIdx).trim();
                val = p.substring(colonIdx + 1).trim();
              }
              const v = val.toUpperCase();
              let badgeColor = "var(--success)";
              let badgeBg = "var(--success-subtle)";
              if (v === "NO") {
                badgeColor = "var(--danger)";
                badgeBg = "rgba(239, 68, 68, 0.15)";
              } else if (v === "NA" || v === "N/A") {
                badgeColor = "var(--text-tertiary)";
                badgeBg = "var(--bg-subtle)";
              }
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-subtle); padding:0.4rem 0.6rem; border-radius:var(--radius-sm); border:1px solid var(--border); font-size:0.78rem;">
                  <span style="color:var(--text-secondary);">${lbl}</span>
                  <span style="font-weight:700; font-size:0.7rem; padding:1px 6px; border-radius:3px; background:${badgeBg}; color:${badgeColor};">${v}</span>
                </div>
              `;
            }).join("")}
          </div>
        `;
      } else {
        respuestasHtml = `<p style="font-size:0.8rem; color:var(--text-tertiary);">Sin respuestas registradas</p>`;
      }

      body.innerHTML = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.75rem; background:var(--bg-card-subtle); padding:0.85rem; border-radius:var(--radius-md); font-size:0.85rem;">
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">EQUIPO:</span><strong>${item.nombre_equipo}</strong></div>
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">SERIE:</span><code>${item.serie || "S/N"}</code></div>
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">CATEGORÍA:</span><span class="badge badge-tecnico">${item.categoria || "GENERAL"}</span></div>
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">UNIDAD:</span>${item.unidad || "-"}</div>
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">TÉCNICO:</span>${item.usuario}</div>
          <div><span style="color:var(--text-muted); display:block; font-size:0.7rem;">FECHA:</span>${item.fecha}</div>
        </div>

        <div style="margin-top:1rem;">
          <h4 style="font-size:0.9rem; font-weight:600; margin-bottom:0.3rem;">Pauta de Control / Evaluaciones:</h4>
          ${respuestasHtml}
        </div>

        <div style="margin-top:1rem;">
          <h4 style="font-size:0.9rem; font-weight:600; margin-bottom:0.3rem;">Observaciones Técnicas:</h4>
          <p style="font-size:0.85rem; color:var(--text-main); background:var(--bg-card-subtle); padding:0.75rem; border-radius:var(--radius-sm); border-left:3px solid var(--primary);">
            ${item.obs || "Sin observaciones adicionales."}
          </p>
        </div>

        ${fotosHtml}
        ${firmaHtml}

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:1.25rem; padding-top:0.85rem; border-top:1px solid var(--border-color); flex-wrap:wrap; gap:0.5rem;">
          <button type="button" onclick="app.openCurrentChequeoPdf()" class="btn btn-primary" style="display:inline-flex; align-items:center; gap:6px; flex:1 1 auto; justify-content:center;" title="Abrir informe oficial en formato PDF">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
            Abrir en Formato PDF
          </button>
          <button type="button" onclick="app.downloadCurrentChequeoPdf()" class="btn btn-outline" style="display:inline-flex; align-items:center; gap:6px; flex:0 0 auto; justify-content:center;" title="Descargar archivo PDF">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Descargar
          </button>
          <button type="button" class="btn btn-outline" onclick="app.closeModal()" style="flex:0 0 auto;">Cerrar</button>
        </div>
      `;

      document.getElementById("modal-detalle").classList.add("active");
    } catch (e) {
      console.error(e);
      this.showToast("Error al abrir detalle", "error");
    }
  },

  closeModal() {
    document.getElementById("modal-detalle").classList.remove("active");
  },

  /* ==========================================================================
     CATÁLOGO GENERAL DE EQUIPOS (2.553) Y FICHA TÉCNICA DESPLEGABLE
     ========================================================================== */
  getEstadoBadgeClass(estado) {
    const e = (estado || "Operativo").toLowerCase().trim();
    if (e === "operativo") return "badge-success";
    if (e.includes("fuera de servicio") || e.includes("dañ") || e.includes("malo")) return "badge-danger";
    if (e.includes("mantenci") || e.includes("repuesto") || e.includes("espera") || e.includes("observaci")) return "badge-warning";
    return "badge-neutral";
  },

  populateEquiposFilterUbicacion() {
    const sel = document.getElementById("equipos-filter-ubicacion");
    if (!sel || sel.options.length > 1) return;
    sel.innerHTML = '<option value="">Todas las Ubicaciones (Servicios)</option>';
    (this.serviciosClinicosOficiales || []).forEach((u) => {
      const opt = document.createElement("option");
      opt.value = u;
      opt.textContent = u;
      sel.appendChild(opt);
    });
  },

  switchEquiposTab(tab) {
    this.currentEquiposTab = tab === "listado" ? "listado" : "catalogo";
    const btnCatalogo = document.getElementById("btn-equipos-subnav-catalogo");
    const btnListado = document.getElementById("btn-equipos-subnav-listado");
    const divCatalogo = document.getElementById("equipos-tab-catalogo");
    const divListado = document.getElementById("equipos-tab-listado");
    const btnExpandAll = document.getElementById("btn-equipos-expand-all");

    if (btnCatalogo) btnCatalogo.classList.toggle("active", this.currentEquiposTab === "catalogo");
    if (btnListado) btnListado.classList.toggle("active", this.currentEquiposTab === "listado");
    if (divCatalogo) divCatalogo.style.display = this.currentEquiposTab === "catalogo" ? "block" : "none";
    if (divListado) divListado.style.display = this.currentEquiposTab === "listado" ? "block" : "none";
    if (btnExpandAll) btnExpandAll.style.display = this.currentEquiposTab === "catalogo" ? "inline-flex" : "none";

    this.renderEquiposViews(this.equiposCatalogData || []);
  },

  onEquiposFilterChange() {
    const q = (document.getElementById("equipos-catalog-search")?.value || "").trim();
    this.loadEquiposCatalog(q);
  },

  _renderEquipoFichaListHTML(eq) {
    const fields = [
      { label: "Nombre", val: eq.nombre },
      { label: "Marca", val: eq.marca },
      { label: "Modelo", val: eq.modelo },
      { label: "Serie", val: eq.serie || "S/N", mono: true },
      { label: "Inventario", val: eq.inventario, mono: true },
      { label: "Fecha de Fabricación", val: eq.fecha_fabricacion },
      { label: "Licitación", val: eq.licitacion },
      { label: "Orden de Compra", val: eq.orden_compra },
      { label: "Proveedor", val: eq.proveedor },
      { label: "RUT del Proveedor", val: eq.rut_proveedor, mono: true },
      { label: "Garantía", val: eq.garantia },
      { label: "Estado del Equipo", val: eq.estado || "Operativo", isEstado: true },
      { label: "Ubicación (Servicio)", val: eq.ubicacion, isUbicacion: true }
    ];

    if (eq.detalles && String(eq.detalles).trim()) {
      fields.push({ label: "Detalles Técnicos", val: eq.detalles, fullWidth: true });
    }

    const itemsHtml = fields.map((f) => {
      const hasVal = f.val !== null && f.val !== undefined && String(f.val).trim() !== "";
      const safeVal = hasVal ? this.escapeHtml(String(f.val)) : "Sin registrar";
      let contentHtml = "";

      if (f.isEstado) {
        const badgeCls = this.getEstadoBadgeClass(f.val);
        contentHtml = `<span class="badge ${badgeCls}" style="align-self: flex-start; font-weight: 700;">${safeVal}</span>`;
      } else if (f.isUbicacion && hasVal) {
        contentHtml = `<span class="equipo-ficha-item-value" style="color: var(--primary);">${safeVal}</span>`;
      } else if (f.mono && hasVal) {
        contentHtml = `<span class="equipo-ficha-item-value" style="font-family: var(--font-mono);">${safeVal}</span>`;
      } else {
        contentHtml = `<span class="equipo-ficha-item-value${hasVal ? "" : " is-empty"}">${safeVal}</span>`;
      }

      const styleExtra = f.fullWidth ? ' style="grid-column: 1 / -1;"' : "";
      return `
        <li class="equipo-ficha-item"${styleExtra}>
          <span class="equipo-ficha-item-label">${f.label}</span>
          ${contentHtml}
        </li>
      `;
    }).join("");

    return `<ul class="equipo-ficha-list">${itemsHtml}</ul>`;
  },

  toggleEquipoFicha(idEquipo, evt) {
    if (evt) evt.stopPropagation();
    const numId = Number(idEquipo);
    if (this.expandedEquiposIds.has(numId)) {
      this.expandedEquiposIds.delete(numId);
    } else {
      this.expandedEquiposIds.add(numId);
    }
    const detailRow = document.getElementById(`equipo-detail-row-${numId}`);
    const mainRow = document.getElementById(`equipo-main-row-${numId}`);
    const btnToggle = document.getElementById(`btn-toggle-ficha-${numId}`);
    const isExpanded = this.expandedEquiposIds.has(numId);

    if (detailRow) detailRow.style.display = isExpanded ? "table-row" : "none";
    if (mainRow) mainRow.classList.toggle("is-expanded", isExpanded);
    if (btnToggle) {
      btnToggle.innerHTML = isExpanded ? "▲ Ocultar Datos" : "▼ Ver Datos";
      btnToggle.classList.toggle("btn-primary", isExpanded);
      btnToggle.classList.toggle("btn-outline", !isExpanded);
    }
    this.syncExpandAllEquiposLabel();
  },

  toggleAllEquiposFichas() {
    const data = this.equiposCatalogData || [];
    if (data.length === 0) return;

    const allCurrentlyExpanded = data.every((eq) => this.expandedEquiposIds.has(Number(eq.id_equipo)));
    if (allCurrentlyExpanded) {
      this.expandedEquiposIds.clear();
      this.equiposAllExpanded = false;
    } else {
      data.forEach((eq) => this.expandedEquiposIds.add(Number(eq.id_equipo)));
      this.equiposAllExpanded = true;
    }
    this.renderEquiposViews(data);
  },

  syncExpandAllEquiposLabel() {
    const label = document.getElementById("btn-equipos-expand-all-label");
    if (!label) return;
    const data = this.equiposCatalogData || [];
    const allExpanded = data.length > 0 && data.every((eq) => this.expandedEquiposIds.has(Number(eq.id_equipo)));
    label.textContent = allExpanded ? "Contraer Todas las Fichas" : "Desplegar Todas las Fichas";
  },

  async loadEquiposCatalog(q = "") {
    try {
      this.populateEquiposFilterUbicacion();
      const searchVal = (q !== undefined && q !== null && q !== "")
        ? q
        : (document.getElementById("equipos-catalog-search")?.value || "").trim();
      const estadoFilter = (document.getElementById("equipos-filter-estado")?.value || "").trim();
      const ubicacionFilter = (document.getElementById("equipos-filter-ubicacion")?.value || "").trim();

      let data = [];
      try {
        const params = new URLSearchParams();
        params.set("limit", "100");
        if (searchVal) params.set("q", searchVal);
        if (estadoFilter) params.set("estado", estadoFilter);
        if (ubicacionFilter) params.set("ubicacion", ubicacionFilter);

        const res = await fetch(`/api/equipos?${params.toString()}`);
        if (res.ok) {
          data = await res.json();
        } else {
          throw new Error("Error en respuesta de /api/equipos");
        }
      } catch (netErr) {
        data = this.searchEquiposOffline(searchVal, estadoFilter, ubicacionFilter);
      }

      this.equiposCatalogData = data;

      const totalEl = document.getElementById("equipos-catalog-total");
      if (totalEl && this.equiposBase && this.equiposBase.length > 0) {
        totalEl.textContent = this.equiposBase.length.toLocaleString();
      }

      this.renderEquiposViews(data);
    } catch (e) {
      console.error("Error al cargar catálogo de equipos:", e);
    }
  },

  renderEquiposViews(data) {
    const tbody = document.getElementById("equipos-catalog-tbody");
    const listadoCont = document.getElementById("equipos-listado-container");
    const listadoCount = document.getElementById("equipos-listado-count");

    if (listadoCount) {
      listadoCount.textContent = `${data.length} equipo${data.length === 1 ? "" : "s"} mostrado${data.length === 1 ? "" : "s"}`;
    }

    if (tbody) {
      tbody.innerHTML = "";
      if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:1.5rem; color:var(--text-tertiary);">No se encontraron equipos médicos coincidentes.</td></tr>`;
      } else {
        data.forEach((eq) => {
          const idEq = Number(eq.id_equipo);
          const isExpanded = this.expandedEquiposIds.has(idEq);
          const estadoTxt = eq.estado || "Operativo";
          const badgeCls = this.getEstadoBadgeClass(estadoTxt);

          const tr = document.createElement("tr");
          tr.id = `equipo-main-row-${idEq}`;
          tr.className = `equipo-row-main${isExpanded ? " is-expanded" : ""}`;
          tr.onclick = () => this.toggleEquipoFicha(idEq);
          tr.innerHTML = `
            <td><strong>#${idEq}</strong></td>
            <td>
              <strong>${this.escapeHtml(eq.nombre || "")}</strong>
              <div style="font-size: 0.7rem; color: var(--text-tertiary);">${this.escapeHtml(eq.categoria || "GENERAL")}</div>
            </td>
            <td>${this.escapeHtml(eq.marca || "-")}</td>
            <td>${this.escapeHtml(eq.modelo || "-")}</td>
            <td><code>${this.escapeHtml(eq.serie || "S/N")}</code></td>
            <td>${eq.inventario ? `<code>${this.escapeHtml(eq.inventario)}</code>` : `<span style="color:var(--text-tertiary);">-</span>`}</td>
            <td>${eq.ubicacion ? `<span style="font-weight:600; color:var(--primary); font-size:0.78rem;">${this.escapeHtml(eq.ubicacion)}</span>` : `<span style="color:var(--text-tertiary); font-size:0.78rem;">Sin asignar</span>`}</td>
            <td><span class="badge ${badgeCls}">${this.escapeHtml(estadoTxt)}</span></td>
            <td class="col-actions" onclick="event.stopPropagation()">
              <div class="action-buttons-group">
                <button type="button" id="btn-toggle-ficha-${idEq}" class="btn ${isExpanded ? "btn-primary" : "btn-outline"} btn-sm" onclick="app.toggleEquipoFicha(${idEq}, event)" title="Desplegar pestaña con datos completos del equipo">
                  ${isExpanded ? "▲ Ocultar Datos" : "▼ Ver Datos"}
                </button>
                <button type="button" class="btn btn-outline btn-sm" onclick="app.openEditEquipmentModal(${idEq})" title="Editar datos del equipo">
                  ✏️ Editar
                </button>
                <button type="button" class="btn btn-primary btn-sm" onclick="app.jumpToChequeoWithEquipoById(${idEq})" title="Iniciar chequeo técnico de este equipo">
                  Chequeo
                </button>
              </div>
            </td>
          `;
          tbody.appendChild(tr);

          // Fila desplegable con el listado completo de atributos del equipo
          const detailTr = document.createElement("tr");
          detailTr.id = `equipo-detail-row-${idEq}`;
          detailTr.className = "equipo-detail-row";
          detailTr.style.display = isExpanded ? "table-row" : "none";
          detailTr.innerHTML = `
            <td colspan="9">
              <div class="equipo-ficha-panel">
                <div class="equipo-ficha-header">
                  <div class="equipo-ficha-title">
                    <span>📋 Ficha de Datos del Equipo #${idEq}:</span>
                    <span style="color: var(--primary);">${this.escapeHtml(eq.nombre || "")}</span>
                    <span class="badge ${badgeCls}">${this.escapeHtml(estadoTxt)}</span>
                  </div>
                  <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                    <button type="button" id="btn-eq-hist-${idEq}" class="btn btn-outline btn-sm" onclick="app.toggleEquipoHistorialDrawer(${idEq}, 'catalogo', event)" title="Ver historial de estados, ubicaciones y documentos relacionados">
                      📜 Historial y Documentos
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="app.openEditEquipmentModal(${idEq})">
                      ✏️ Editar Datos
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="app.jumpToChequeoWithEquipoById(${idEq})">
                      Hacer Chequeo
                    </button>
                    <button type="button" class="btn btn-subtle btn-sm" onclick="app.toggleEquipoFicha(${idEq}, event)">
                      ▲ Cerrar
                    </button>
                  </div>
                </div>
                ${this._renderEquipoFichaListHTML(eq)}
                <div id="equipo-historial-drawer-catalogo-${idEq}" class="equipo-historial-drawer" style="display: none;"></div>
              </div>
            </td>
          `;
          tbody.appendChild(detailTr);
        });
      }
    }

    if (listadoCont) {
      listadoCont.innerHTML = "";
      if (data.length === 0) {
        listadoCont.innerHTML = `<div style="text-align:center; padding:1.5rem; color:var(--text-tertiary);">No se encontraron equipos médicos coincidentes.</div>`;
      } else {
        data.forEach((eq) => {
          const idEq = Number(eq.id_equipo);
          const estadoTxt = eq.estado || "Operativo";
          const badgeCls = this.getEstadoBadgeClass(estadoTxt);
          const card = document.createElement("div");
          card.className = "equipos-listado-card";
          card.innerHTML = `
            <div class="equipo-ficha-header">
              <div class="equipo-ficha-title">
                <span class="badge badge-tecnico">#${idEq}</span>
                <span>${this.escapeHtml(eq.nombre || "")}</span>
                <span class="badge ${badgeCls}">${this.escapeHtml(estadoTxt)}</span>
                ${eq.ubicacion ? `<span class="badge badge-ingeniero">📍 ${this.escapeHtml(eq.ubicacion)}</span>` : ""}
              </div>
              <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                <button type="button" id="btn-eq-hist-listado-${idEq}" class="btn btn-outline btn-sm" onclick="app.toggleEquipoHistorialDrawer(${idEq}, 'listado', event)">
                  📜 Historial y Documentos
                </button>
                <button type="button" class="btn btn-outline btn-sm" onclick="app.openEditEquipmentModal(${idEq})">
                  ✏️ Editar Datos
                </button>
                <button type="button" class="btn btn-primary btn-sm" onclick="app.jumpToChequeoWithEquipoById(${idEq})">
                  Hacer Chequeo
                </button>
              </div>
            </div>
            ${this._renderEquipoFichaListHTML(eq)}
            <div id="equipo-historial-drawer-listado-${idEq}" class="equipo-historial-drawer" style="display: none;"></div>
          `;
          listadoCont.appendChild(card);
        });
      }
    }

    this.syncExpandAllEquiposLabel();
  },

  async toggleEquipoHistorialDrawer(idEquipo, mode = "catalogo", evt = null) {
    if (evt) evt.stopPropagation();
    const drawerId = `equipo-historial-drawer-${mode}-${idEquipo}`;
    const drawer = document.getElementById(drawerId);
    if (!drawer) return;

    const btnId = mode === "listado" ? `btn-eq-hist-listado-${idEquipo}` : `btn-eq-hist-${idEquipo}`;
    const btn = document.getElementById(btnId);

    if (drawer.style.display === "block") {
      drawer.style.display = "none";
      if (btn) {
        btn.classList.remove("btn-primary");
        btn.classList.add("btn-outline");
      }
      return;
    }

    drawer.style.display = "block";
    if (btn) {
      btn.classList.remove("btn-outline");
      btn.classList.add("btn-primary");
    }

    drawer.innerHTML = `
      <div style="padding: 1rem; text-align: center; color: var(--text-tertiary); font-size: 0.82rem;">
        <span class="spinner-border spinner-border-sm" style="width:14px;height:14px;border-width:2px;"></span>
        Cargando historial del equipo y documentos relacionados...
      </div>
    `;

    try {
      const res = await fetch(`/api/equipos/${idEquipo}/historial`);
      if (!res.ok) throw new Error("No se pudo cargar el historial del equipo");
      const data = await res.json();
      const historial = Array.isArray(data.historial) ? data.historial : [];
      const documentos = Array.isArray(data.documentos) ? data.documentos : [];

      const docsHtml = documentos.length === 0
        ? `<div style="font-size: 0.8rem; color: var(--text-tertiary); padding: 0.5rem 0;">No hay documentos PDF registrados para este equipo aún.</div>`
        : documentos.map((doc) => {
            const isRetiro = doc.tipo === "ACTA_RETIRO";
            const badgeStyle = isRetiro
              ? "background: rgba(245, 158, 11, 0.14); color: #d97706;"
              : doc.tipo === "ACTA_ENTREGA"
                ? "background: rgba(14, 165, 233, 0.14); color: #0284c7;"
                : "background: rgba(16, 185, 129, 0.14); color: #059669;";
            const pdfHref = `${doc.pdf_url}${doc.pdf_url.includes("?") ? "&" : "?"}download=true`;
            return `
              <div class="equipo-doc-item" style="display: flex; justify-content: space-between; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
                <div style="min-width: 0; flex: 1;">
                  <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                    <span class="badge" style="${badgeStyle} font-weight: 700; font-size: 0.68rem;">${this.escapeHtml(doc.etiqueta || doc.tipo)}</span>
                    <strong style="font-size: 0.82rem; color: var(--text-primary);">${this.escapeHtml(doc.folio || "")}</strong>
                    <span style="font-size: 0.72rem; color: var(--text-tertiary);">${this.escapeHtml(doc.fecha_fmt || doc.fecha || "")}</span>
                  </div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 3px;">
                    ${this.escapeHtml(doc.subtitulo || "")}
                  </div>
                </div>
                <button type="button" class="btn btn-outline btn-xs" onclick="app.handlePdfDownloadOrView('${this.escapeHtml(pdfHref)}', '${this.escapeHtml(doc.download_filename || 'Documento_EEMM.pdf')}')" style="display: inline-flex; align-items: center; gap: 4px; font-weight: 600; flex-shrink: 0;">
                  📄 Ver PDF
                </button>
              </div>
            `;
          }).join("");

      const histHtml = historial.length === 0
        ? `<div style="font-size: 0.8rem; color: var(--text-tertiary); padding: 0.5rem 0;">Sin movimientos ni cambios de estado registrados en el historial.</div>`
        : historial.map((h) => {
            const tipoMap = {
              "ENTREGA": { label: "Entrega", color: "#0284c7", bg: "rgba(14, 165, 233, 0.14)" },
              "RETIRO": { label: "Retiro", color: "#d97706", bg: "rgba(245, 158, 11, 0.15)" },
              "CAMBIO_ESTADO_ACTA": { label: "Cambio en Acta", color: "#7c3aed", bg: "rgba(124, 58, 237, 0.14)" },
              "ACTUALIZACION_FICHA": { label: "Edición Ficha", color: "#475569", bg: "rgba(100, 116, 139, 0.15)" },
              "CHEQUEO_PREVENTIVO": { label: "Chequeo", color: "#059669", bg: "rgba(16, 185, 129, 0.14)" },
              "REVISION_SERVICIO": { label: "Rev. Servicio", color: "#0891b2", bg: "rgba(8, 145, 178, 0.14)" },
              "REPARACION": { label: "Reparación", color: "#dc2626", bg: "rgba(220, 38, 38, 0.12)" }
            };
            const meta = tipoMap[h.tipo] || { label: h.tipo || "Evento", color: "#0284c7", bg: "rgba(14, 165, 233, 0.12)" };
            const cambioEstado = h.estado_nuevo
              ? `<span style="font-size: 0.74rem; font-weight: 700;">Estado: ${h.estado_anterior && h.estado_anterior !== h.estado_nuevo ? `${this.escapeHtml(h.estado_anterior)} → ` : ""}<span class="badge ${this.getEstadoBadgeClass(h.estado_nuevo)}">${this.escapeHtml(h.estado_nuevo)}</span></span>`
              : "";
            const cambioUbi = h.ubicacion_nueva
              ? `<span style="font-size: 0.74rem; color: var(--text-secondary);">Ubicación: <strong>${this.escapeHtml(h.ubicacion_nueva)}</strong></span>`
              : "";

            return `
              <div class="equipo-hist-item">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                  <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                    <span class="badge" style="background: ${meta.bg}; color: ${meta.color}; font-weight: 700; font-size: 0.68rem;">${this.escapeHtml(meta.label)}</span>
                    ${h.folio ? `<code style="font-size: 0.72rem;">${this.escapeHtml(h.folio)}</code>` : ""}
                  </div>
                  <span style="font-size: 0.72rem; color: var(--text-tertiary);">${this.escapeHtml(h.fecha_fmt || h.fecha || "")}</span>
                </div>
                ${(cambioEstado || cambioUbi) ? `<div style="display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center; margin-top: 4px;">${cambioEstado} ${cambioUbi}</div>` : ""}
                ${h.detalle ? `<div style="font-size: 0.76rem; color: var(--text-primary); margin-top: 4px; line-height: 1.35;">${this.escapeHtml(h.detalle)}</div>` : ""}
                <div style="font-size: 0.7rem; color: var(--text-tertiary); margin-top: 3px;">
                  Registrado por: <strong>${this.escapeHtml(h.usuario || "Unidad EEMM")}</strong>
                  ${h.pdf_url ? ` · <a href="#" onclick="event.preventDefault(); app.handlePdfDownloadOrView('${this.escapeHtml(h.pdf_url)}?download=true', '${this.escapeHtml((h.folio || 'Doc') + '.pdf')}');" style="color: var(--primary); font-weight: 600;">Abrir PDF</a>` : ""}
                </div>
              </div>
            `;
          }).join("");

      drawer.innerHTML = `
        <div class="equipo-historial-grid">
          <div class="equipo-historial-box">
            <div class="equipo-historial-box-title">
              <span>📄 Documentos Relacionados (${documentos.length})</span>
            </div>
            <div style="max-height: 290px; overflow-y: auto;">${docsHtml}</div>
          </div>
          <div class="equipo-historial-box">
            <div class="equipo-historial-box-title">
              <span>📜 Historial de Estados y Movimientos (${historial.length})</span>
            </div>
            <div style="max-height: 290px; overflow-y: auto;">${histHtml}</div>
          </div>
        </div>
      `;
    } catch (err) {
      drawer.innerHTML = `<div style="padding: 0.85rem; color: var(--danger); font-size: 0.82rem;">Error cargando historial: ${this.escapeHtml(err.message || "Error del servidor")}</div>`;
    }
  },

  searchCatalogDebounced() {
    clearTimeout(this.debounceTimers.catalog);
    const q = document.getElementById("equipos-catalog-search").value.trim();
    this.debounceTimers.catalog = setTimeout(() => this.loadEquiposCatalog(q), 300);
  },

  jumpToChequeoWithEquipoById(idEquipo) {
    const eq = (this.equiposCatalogData || []).find((item) => Number(item.id_equipo) === Number(idEquipo))
      || (this.equiposBase || []).find((item) => Number(item.id_equipo) === Number(idEquipo));
    if (eq) {
      this.jumpToChequeoWithEquipo(eq);
    }
  },

  jumpToChequeoWithEquipo(eq) {
    this.navigate("chequeo");
    this.selectEquipment(eq);
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  /* ==========================================================================
     CREACIÓN Y EDICIÓN DE EQUIPOS MÉDICOS
     ========================================================================== */
  _ensureModalUbicacionOptions() {
    const selUbicacion = document.getElementById("ne-ubicacion");
    if (selUbicacion && selUbicacion.options.length <= 1) {
      selUbicacion.innerHTML = '<option value="">Seleccionar Unidad Hospitalaria...</option>';
      const unidades = this.serviciosClinicosOficiales || [];
      unidades.forEach((u) => {
        const opt = document.createElement("option");
        opt.value = u;
        opt.textContent = u;
        selUbicacion.appendChild(opt);
      });
    }
  },

  openNewEquipmentModal() {
    const modal = document.getElementById("modal-nuevo-equipo");
    if (!modal) return;
    const form = document.getElementById("form-nuevo-equipo");
    if (form) form.reset();

    const idInput = document.getElementById("ne-id-equipo");
    if (idInput) idInput.value = "";

    const tituloEl = document.getElementById("modal-equipo-titulo");
    const subtituloEl = document.getElementById("modal-equipo-subtitulo");
    const btnLabelEl = document.getElementById("btn-submit-nuevo-equipo-label");
    if (tituloEl) tituloEl.textContent = "Registrar Nuevo Equipo Médico";
    if (subtituloEl) subtituloEl.textContent = "Incorporar equipamiento clínico al inventario maestro hospitalario";
    if (btnLabelEl) btnLabelEl.textContent = "Guardar Equipo en Catálogo";

    this._ensureModalUbicacionOptions();

    modal.classList.add("active");
    setTimeout(() => {
      const input = document.getElementById("ne-nombre");
      if (input) input.focus();
    }, 100);
  },

  async openEditEquipmentModal(idEquipo) {
    const modal = document.getElementById("modal-nuevo-equipo");
    if (!modal) return;

    let eq = (this.equiposCatalogData || []).find((item) => Number(item.id_equipo) === Number(idEquipo))
      || (this.equiposBase || []).find((item) => Number(item.id_equipo) === Number(idEquipo));

    try {
      const res = await fetch(`/api/equipos/${idEquipo}`);
      if (res.ok) {
        eq = await res.json();
      }
    } catch (_) {
      // Usar datos locales en caso de no haber conexión
    }

    if (!eq) {
      this.showToast("No se encontró el equipo seleccionado.", "error");
      return;
    }

    const form = document.getElementById("form-nuevo-equipo");
    if (form) form.reset();
    this._ensureModalUbicacionOptions();

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val !== null && val !== undefined ? String(val) : "";
    };

    setVal("ne-id-equipo", eq.id_equipo);
    setVal("ne-nombre", eq.nombre || "");
    setVal("ne-marca", eq.marca || "");
    setVal("ne-modelo", eq.modelo || "");
    setVal("ne-serie", eq.serie || "");
    setVal("ne-inventario", eq.inventario || "");
    setVal("ne-fecha-fabricacion", eq.fecha_fabricacion || "");
    setVal("ne-licitacion", eq.licitacion || "");
    setVal("ne-orden-compra", eq.orden_compra || "");
    setVal("ne-proveedor", eq.proveedor || "");
    setVal("ne-rut-proveedor", eq.rut_proveedor || "");
    setVal("ne-garantia", eq.garantia || "");
    setVal("ne-categoria", eq.categoria || "GENERAL");
    setVal("ne-codigo", eq.codigo_origen || "");
    setVal("ne-detalles", eq.detalles || "");

    const selEstado = document.getElementById("ne-estado");
    if (selEstado) {
      const targetEstado = eq.estado || "Operativo";
      if (![...selEstado.options].some((o) => o.value === targetEstado)) {
        const opt = document.createElement("option");
        opt.value = targetEstado;
        opt.textContent = targetEstado;
        selEstado.appendChild(opt);
      }
      selEstado.value = targetEstado;
    }

    const selUbicacion = document.getElementById("ne-ubicacion");
    if (selUbicacion) {
      const targetUbi = eq.ubicacion || "";
      if (targetUbi && ![...selUbicacion.options].some((o) => o.value === targetUbi)) {
        const opt = document.createElement("option");
        opt.value = targetUbi;
        opt.textContent = targetUbi;
        selUbicacion.appendChild(opt);
      }
      selUbicacion.value = targetUbi;
    }

    const tituloEl = document.getElementById("modal-equipo-titulo");
    const subtituloEl = document.getElementById("modal-equipo-subtitulo");
    const btnLabelEl = document.getElementById("btn-submit-nuevo-equipo-label");
    if (tituloEl) tituloEl.textContent = `Editar Datos del Equipo #${eq.id_equipo}`;
    if (subtituloEl) subtituloEl.textContent = "Actualizar ficha técnica, proveedor, garantía, estado y ubicación";
    if (btnLabelEl) btnLabelEl.textContent = "Guardar Cambios";

    modal.classList.add("active");
    setTimeout(() => {
      const input = document.getElementById("ne-nombre");
      if (input) input.focus();
    }, 100);
  },

  closeNewEquipmentModal() {
    const modal = document.getElementById("modal-nuevo-equipo");
    if (modal) modal.classList.remove("active");
  },

  async submitNewEquipment(e) {
    e.preventDefault();
    const btn = document.getElementById("btn-submit-nuevo-equipo");
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
      Guardando...
    `;

    const idEquipoEditRaw = (document.getElementById("ne-id-equipo")?.value || "").trim();
    const isEdit = idEquipoEditRaw !== "";
    const idEquipoEdit = isEdit ? parseInt(idEquipoEditRaw, 10) : null;

    const getVal = (id) => (document.getElementById(id)?.value || "").trim();

    const nombre = getVal("ne-nombre");
    const marca = getVal("ne-marca");
    const modelo = getVal("ne-modelo");
    const serie = getVal("ne-serie") || "S/N";
    const inventario = getVal("ne-inventario");
    const fecha_fabricacion = getVal("ne-fecha-fabricacion");
    const licitacion = getVal("ne-licitacion");
    const orden_compra = getVal("ne-orden-compra");
    const proveedor = getVal("ne-proveedor");
    const rut_proveedor = getVal("ne-rut-proveedor");
    const garantia = getVal("ne-garantia");
    const categoria = getVal("ne-categoria") || "GENERAL";
    const ubicacion = getVal("ne-ubicacion") || "";
    const estado = getVal("ne-estado") || "Operativo";
    const codigoRaw = getVal("ne-codigo");
    const codigo_origen = codigoRaw ? parseInt(codigoRaw, 10) || null : null;
    const detalles = getVal("ne-detalles");

    if (!nombre) {
      this.showToast("El nombre del equipo es obligatorio.", "warning");
      btn.disabled = false;
      btn.innerHTML = originalText;
      return;
    }

    const payload = {
      nombre,
      marca,
      modelo,
      serie,
      inventario,
      fecha_fabricacion,
      licitacion,
      orden_compra,
      proveedor,
      rut_proveedor,
      garantia,
      categoria,
      estado,
      ubicacion,
      codigo_origen,
      detalles
    };

    let equipoGuardado = null;
    try {
      try {
        const url = isEdit ? `/api/equipos/${idEquipoEdit}` : "/api/equipos";
        const method = isEdit ? "PUT" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          equipoGuardado = await res.json();
        } else {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Error del servidor al guardar equipo");
        }
      } catch (netErr) {
        if (isEdit) {
          console.warn("Actualizando equipo en memoria local:", netErr);
          equipoGuardado = { id_equipo: idEquipoEdit, ...payload };
          this.showToast("Cambios aplicados en vista local (sin conexión).", "info");
        } else {
          // Modo offline / fallo de conexión: crear localmente
          console.warn("Registrando equipo en modo local:", netErr);
          const tempId = Date.now();
          equipoGuardado = {
            id_equipo: tempId,
            ...payload
          };
          const cachedCustom = JSON.parse(localStorage.getItem("eemm_custom_equipos") || "[]");
          cachedCustom.unshift(equipoGuardado);
          localStorage.setItem("eemm_custom_equipos", JSON.stringify(cachedCustom));
          this.showToast("Equipo guardado localmente (Modo sin conexión).", "info");
        }
      }

      if (!this.equiposBase) this.equiposBase = [];
      if (isEdit) {
        const idxBase = this.equiposBase.findIndex((item) => Number(item.id_equipo) === Number(idEquipoEdit));
        if (idxBase !== -1) this.equiposBase[idxBase] = { ...this.equiposBase[idxBase], ...equipoGuardado };
        this.expandedEquiposIds.add(Number(idEquipoEdit));
      } else {
        this.equiposBase.unshift(equipoGuardado);
      }

      // Si estamos en la vista de catálogo, refrescar la tabla y el listado
      if (this.activeTab === "equipos") {
        await this.loadEquiposCatalog();
      }

      // Actualizar contadores si están en pantalla
      const totalEl = document.getElementById("equipos-catalog-total");
      if (totalEl) {
        totalEl.textContent = this.equiposBase.length.toLocaleString();
      }

      this.closeNewEquipmentModal();
      this.showToast(
        isEdit ? `¡Datos de "${nombre}" actualizados con éxito!` : `¡Equipo "${nombre}" registrado con éxito!`,
        "success"
      );

      if (!isEdit) {
        setTimeout(() => {
          if (confirm(`¿Deseas realizar un chequeo preventivo inmediato a "${nombre}" (Serie: ${serie})?`)) {
            this.jumpToChequeoWithEquipo(equipoGuardado);
          }
        }, 350);
      }

    } catch (err) {
      console.error("Error al guardar equipo:", err);
      this.showToast(err.message || "Error al guardar el equipo médico.", "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  },

  /* ==========================================================================
     DASHBOARD DEL PROYECTO (Métricas de Equipos, Chequeos y Bodega)
     ========================================================================== */
  async loadProjectDashboard() {
    try {
      const res = await fetch("/api/stats");
      if (!res.ok) throw new Error("Error en servidor al obtener estadísticas");
      const stats = await res.json();

      // 1. KPIs Bento
      const elEquipos = document.getElementById("dash-kpi-total-equipos");
      if (elEquipos) elEquipos.textContent = (stats.total_equipos || 0).toLocaleString();

      const elChequeos = document.getElementById("dash-kpi-total-chequeos");
      if (elChequeos) elChequeos.textContent = (stats.total_chequeos || 0).toLocaleString();

      const elRevisiones = document.getElementById("dash-kpi-total-revisiones");
      if (elRevisiones) elRevisiones.textContent = (stats.total_revisiones_servicio || 0).toLocaleString();

      const elCajas = document.getElementById("dash-kpi-total-cajas");
      if (elCajas) elCajas.textContent = (stats.total_cajas_inventario || 0).toLocaleString();

      const elUpdate = document.getElementById("dashboard-last-update");
      if (elUpdate) {
        const now = new Date();
        elUpdate.textContent = "Actualizado: " + now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      }

      // 2. Estado Operativo del Parque Tecnológico
      const totalEquipos = stats.total_equipos || 1;
      const estadoMap = stats.equipos_por_estado || {};
      const estadoColors = {
        "Operativo": { color: "#16a34a", bg: "rgba(22, 163, 74, 0.12)", border: "rgba(22, 163, 74, 0.3)" },
        "En Mantención": { color: "#d97706", bg: "rgba(217, 119, 6, 0.12)", border: "rgba(217, 119, 6, 0.3)" },
        "En Reparación": { color: "#ea580c", bg: "rgba(234, 88, 12, 0.12)", border: "rgba(234, 88, 12, 0.3)" },
        "Fuera de Servicio": { color: "#dc2626", bg: "rgba(220, 38, 38, 0.12)", border: "rgba(220, 38, 38, 0.3)" },
        "De Baja": { color: "#64748b", bg: "rgba(100, 116, 139, 0.12)", border: "rgba(100, 116, 139, 0.3)" },
        "Baja": { color: "#64748b", bg: "rgba(100, 116, 139, 0.12)", border: "rgba(100, 116, 139, 0.3)" }
      };
      const defaultColor = { color: "#0284c7", bg: "rgba(2, 132, 199, 0.12)", border: "rgba(2, 132, 199, 0.3)" };

      // Pills en cabecera
      const pillsContainer = document.getElementById("dash-estado-pills");
      if (pillsContainer) {
        pillsContainer.innerHTML = "";
        Object.entries(estadoMap).forEach(([estado, cant]) => {
          const cfg = estadoColors[estado] || defaultColor;
          const span = document.createElement("span");
          span.style.cssText = `font-size: 0.75rem; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background: ${cfg.bg}; color: ${cfg.color}; border: 1px solid ${cfg.border}; display: inline-flex; align-items: center; gap: 4px;`;
          span.innerHTML = `<span style="width: 6px; height: 6px; border-radius: 50%; background: ${cfg.color};"></span>${estado}: ${cant.toLocaleString()}`;
          pillsContainer.appendChild(span);
        });
      }

      // Barra de progreso segmentada
      const barContainer = document.getElementById("dash-estado-segmented-bar");
      if (barContainer) {
        barContainer.innerHTML = "";
        Object.entries(estadoMap).forEach(([estado, cant]) => {
          const cfg = estadoColors[estado] || defaultColor;
          const pct = Math.max(0.5, ((cant / totalEquipos) * 100)).toFixed(1);
          const seg = document.createElement("div");
          seg.style.cssText = `height: 100%; width: ${pct}%; background: ${cfg.color}; transition: width 0.3s;`;
          seg.title = `${estado}: ${cant} (${pct}%)`;
          barContainer.appendChild(seg);
        });
      }

      // Leyenda
      const legendContainer = document.getElementById("dash-estado-legend");
      if (legendContainer) {
        legendContainer.innerHTML = "";
        Object.entries(estadoMap).forEach(([estado, cant]) => {
          const cfg = estadoColors[estado] || defaultColor;
          const pct = ((cant / totalEquipos) * 100).toFixed(1);
          const item = document.createElement("div");
          item.style.cssText = "display: flex; align-items: center; gap: 6px; color: var(--text-secondary);";
          item.innerHTML = `
            <span style="width: 10px; height: 10px; border-radius: 50%; background: ${cfg.color}; flex-shrink: 0;"></span>
            <span><strong>${estado}</strong>: ${cant.toLocaleString()} <span style="color: var(--text-tertiary); font-size: 0.72rem;">(${pct}%)</span></span>
          `;
          legendContainer.appendChild(item);
        });
      }

      // 3. Distribución por Servicio Clínico
      const servContainer = document.getElementById("dash-servicios-list");
      if (servContainer) {
        servContainer.innerHTML = "";
        const listServ = (stats.top_unidades && stats.top_unidades.length > 0)
          ? stats.top_unidades
          : (stats.top_servicios_rev || []);

        if (listServ.length === 0) {
          servContainer.innerHTML = `<div style="font-size: 0.8rem; color: var(--text-tertiary); padding: 0.5rem 0;">Sin inspecciones registradas aún.</div>`;
        } else {
          const maxVal = Math.max(...listServ.map(s => s.cant || 1), 1);
          listServ.forEach((s) => {
            const div = document.createElement("div");
            div.style.marginBottom = "0.75rem";
            div.innerHTML = `
              <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
                <span><strong>${s.unidad || "Sin Servicio"}</strong></span>
                <span>${s.cant} inspecciones</span>
              </div>
              <div style="height:6px; background:var(--bg-card-subtle); border-radius:3px; overflow:hidden;">
                <div style="height:100%; width:${Math.min(100, Math.round((s.cant / maxVal) * 100))}%; background:#0284c7; border-radius:3px;"></div>
              </div>
            `;
            servContainer.appendChild(div);
          });
        }
      }

      // 4. Equipos por Categoría Técnica
      const catContainer = document.getElementById("dash-categorias-list");
      if (catContainer) {
        catContainer.innerHTML = "";
        const listCat = stats.equipos_por_categoria || [];
        if (listCat.length === 0) {
          catContainer.innerHTML = `<div style="font-size: 0.8rem; color: var(--text-tertiary); padding: 0.5rem 0;">Sin categorías registradas.</div>`;
        } else {
          const maxCat = Math.max(...listCat.map(c => c.cant || 1), 1);
          listCat.forEach((c) => {
            const div = document.createElement("div");
            div.style.marginBottom = "0.75rem";
            div.innerHTML = `
              <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
                <span><strong>${c.categoria}</strong></span>
                <span>${c.cant.toLocaleString()} equipos</span>
              </div>
              <div style="height:6px; background:var(--bg-card-subtle); border-radius:3px; overflow:hidden;">
                <div style="height:100%; width:${Math.min(100, Math.round((c.cant / maxCat) * 100))}%; background:#8b5cf6; border-radius:3px;"></div>
              </div>
            `;
            catContainer.appendChild(div);
          });
        }
      }

      // 5. Actividad por Técnico EEMM
      const tecContainer = document.getElementById("dash-tecnicos-list");
      if (tecContainer) {
        tecContainer.innerHTML = "";
        const listTec = stats.por_tecnico || [];
        if (listTec.length === 0) {
          tecContainer.innerHTML = `<div style="font-size: 0.8rem; color: var(--text-tertiary); padding: 0.5rem 0;">Sin actividad técnica registrada aún.</div>`;
        } else {
          const maxTec = Math.max(...listTec.map(t => t.cant || 1), 1);
          listTec.forEach((t) => {
            const div = document.createElement("div");
            div.style.marginBottom = "0.75rem";
            div.innerHTML = `
              <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
                <span><strong>${t.usuario || "Técnico"}</strong></span>
                <span>${t.cant} chequeos</span>
              </div>
              <div style="height:6px; background:var(--bg-card-subtle); border-radius:3px; overflow:hidden;">
                <div style="height:100%; width:${Math.min(100, Math.round((t.cant / maxTec) * 100))}%; background:#10b981; border-radius:3px;"></div>
              </div>
            `;
            tecContainer.appendChild(div);
          });
        }
      }

      // 6. Actividad Reciente (Últimos Chequeos)
      const tbody = document.getElementById("dash-recent-tbody");
      if (tbody) {
        tbody.innerHTML = "";
        const ultimos = stats.ultimos_chequeos || [];
        if (ultimos.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-tertiary); padding: 1.5rem;">No hay chequeos recientes registrados</td></tr>`;
        } else {
          ultimos.forEach((c) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
              <td><strong>#${c.id_registro}</strong></td>
              <td style="white-space: nowrap; font-size: 0.8rem; color: var(--text-secondary);">${c.fecha || "-"}</td>
              <td>
                <div style="font-weight: 600;">${c.nombre_equipo || "Equipo Clínico"}</div>
                ${c.marca || c.modelo ? `<div style="font-size: 0.72rem; color: var(--text-tertiary);">${c.marca || ""} ${c.modelo || ""}</div>` : ""}
              </td>
              <td><code>${c.serie || "-"}</code></td>
              <td><span style="font-size: 0.8rem;">${c.unidad || "-"}</span></td>
              <td><span class="badge badge-tecnico">${c.usuario || "-"}</span></td>
            `;
            tbody.appendChild(tr);
          });
        }
      }

    } catch (e) {
      console.warn("Fallo cargando dashboard desde /api/stats:", e);
      if (window.OfflineManager) {
        const equipos = (await window.OfflineManager.getCachedData("equipos")) || [];
        const registros = (await window.OfflineManager.getCachedData("last_historial")) || [];
        const inventario = (await window.OfflineManager.getCachedData("inventario")) || [];

        if (equipos.length > 0 || registros.length > 0) {
          const elEquipos = document.getElementById("dash-kpi-total-equipos");
          if (elEquipos) elEquipos.textContent = equipos.length.toLocaleString();

          const elChequeos = document.getElementById("dash-kpi-total-chequeos");
          if (elChequeos) elChequeos.textContent = registros.length.toLocaleString();

          const elCajas = document.getElementById("dash-kpi-total-cajas");
          if (elCajas) elCajas.textContent = inventario.length.toLocaleString();

          const elUpdate = document.getElementById("dashboard-last-update");
          if (elUpdate) elUpdate.textContent = "Modo Local (Offline)";
        }
      }
    }
  },

  /* ==========================================================================
     PANEL ADMINISTRADOR
     ========================================================================== */
  async loadAdminDashboard() {
    try {
      const res = await fetch("/api/stats");
      const stats = await res.json();

      document.getElementById("kpi-total-equipos").textContent = stats.total_equipos.toLocaleString();
      document.getElementById("kpi-total-chequeos").textContent = stats.total_chequeos.toLocaleString();
      document.getElementById("kpi-con-multimedia").textContent = stats.chequeos_con_multimedia.toLocaleString();
      document.getElementById("kpi-total-cajas").textContent = stats.total_cajas_inventario.toLocaleString();

      // Unidades
      const unidadesContainer = document.getElementById("stats-unidades-list");
      unidadesContainer.innerHTML = "";
      stats.top_unidades.forEach((u) => {
        const div = document.createElement("div");
        div.style.marginBottom = "0.75rem";
        div.innerHTML = `
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
            <span><strong>${u.unidad}</strong></span>
            <span>${u.cant} chequeos</span>
          </div>
          <div style="height:6px; background:var(--bg-card-subtle); border-radius:3px; overflow:hidden;">
            <div style="height:100%; width:${Math.min(100, (u.cant / stats.total_chequeos) * 250)}%; background:var(--primary);"></div>
          </div>
        `;
        unidadesContainer.appendChild(div);
      });

      // Técnicos
      const tecnicosContainer = document.getElementById("stats-tecnicos-list");
      tecnicosContainer.innerHTML = "";
      stats.por_tecnico.forEach((t) => {
        const div = document.createElement("div");
        div.style.marginBottom = "0.75rem";
        div.innerHTML = `
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:2px;">
            <span><strong>${t.usuario}</strong></span>
            <span>${t.cant} chequeos</span>
          </div>
          <div style="height:6px; background:var(--bg-card-subtle); border-radius:3px; overflow:hidden;">
            <div style="height:100%; width:${Math.min(100, (t.cant / stats.total_chequeos) * 200)}%; background:var(--accent);"></div>
          </div>
        `;
        tecnicosContainer.appendChild(div);
      });

      // Cargar tabla de usuarios
      this.loadAdminUsers();

    } catch (e) {
      console.error("Error cargando dashboard:", e);
    }
  },

  /* ==========================================================================
     ADMINISTRACIÓN DE USUARIOS (CRUD)
     ========================================================================== */
  async loadAdminUsers() {
    try {
      const res = await fetch("/api/admin/users");
      const users = await res.json();
      const tbody = document.getElementById("admin-users-tbody");
      if (!tbody) return;
      tbody.innerHTML = "";

      users.forEach((u) => {
        const tr = document.createElement("tr");
        let roleBadge = `<span class="badge badge-tecnico">Técnico</span>`;
        if (u.rol === "administrador") {
          roleBadge = `<span class="badge badge-admin">Administrador</span>`;
        } else if (u.rol === "ingeniero") {
          roleBadge = `<span class="badge badge-ingeniero">Ingeniero</span>`;
        }

        const isMe = this.currentUser && this.currentUser.id === u.id;

        tr.innerHTML = `
          <td><strong>#${u.id}</strong></td>
          <td><strong>${u.nombre}</strong></td>
          <td><code>${u.rut || "-"}</code></td>
          <td>${u.correo}</td>
          <td>${roleBadge}</td>
          <td class="col-actions">
            <div class="action-buttons-group">
              <button class="btn btn-outline btn-sm" onclick='app.openUserModal(${JSON.stringify(u)})'>
                Editar
              </button>
              ${!isMe ? `
                <button class="btn btn-subtle btn-sm" style="color: var(--danger);" onclick="app.deleteUser(${u.id}, '${u.nombre}')">
                  Eliminar
                </button>
              ` : `<span style="font-size:0.75rem; color:var(--text-tertiary); padding:4px 8px;">(Tú)</span>`}
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error("Error cargando usuarios admin:", e);
    }
  },

  openUserModal(user = null) {
    const modal = document.getElementById("modal-user");
    const title = document.getElementById("modal-user-title");
    const idInput = document.getElementById("user-edit-id");
    const pwdReq = document.getElementById("user-pwd-req");
    const pwdHint = document.getElementById("user-pwd-hint");
    const pwdInput = document.getElementById("user-password");

    if (user) {
      title.textContent = `Editar Usuario: ${user.nombre}`;
      idInput.value = user.id;
      document.getElementById("user-nombre").value = user.nombre;
      document.getElementById("user-rut").value = user.rut || "";
      document.getElementById("user-correo").value = user.correo;
      document.getElementById("user-rol").value = user.rol;
      pwdInput.value = "";
      pwdInput.required = false;
      pwdReq.style.display = "none";
      pwdHint.style.display = "block";
    } else {
      title.textContent = "Nuevo Usuario";
      idInput.value = "";
      document.getElementById("form-user").reset();
      pwdInput.required = true;
      pwdReq.style.display = "inline";
      pwdHint.style.display = "none";
    }
    modal.classList.add("active");
  },

  closeUserModal() {
    document.getElementById("modal-user").classList.remove("active");
  },

  async saveUser(e) {
    e.preventDefault();
    const id = document.getElementById("user-edit-id").value;
    const nombre = document.getElementById("user-nombre").value.trim();
    const rut = document.getElementById("user-rut").value.trim();
    const correo = document.getElementById("user-correo").value.trim();
    const password = document.getElementById("user-password").value;
    const rol = document.getElementById("user-rol").value;

    const payload = { nombre, rut, correo, rol };
    if (password) payload.password = password;

    const btn = document.getElementById("btn-save-user");
    btn.disabled = true;
    btn.textContent = "Guardando...";

    try {
      const url = id ? `/api/admin/users/${id}` : `/api/admin/users`;
      const method = id ? "PUT" : "POST";

      const res = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Error al guardar usuario");
      }

      this.showToast(id ? "Usuario actualizado exitosamente" : "Usuario creado exitosamente", "success");
      this.closeUserModal();
      this.loadAdminUsers();
    } catch (err) {
      this.showToast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Guardar Usuario";
    }
  },

  async deleteUser(id, nombre) {
    if (!confirm(`¿Estás seguro de que deseas eliminar al usuario "${nombre}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Error al eliminar usuario");
      }
      this.showToast("Usuario eliminado correctamente", "info");
      this.loadAdminUsers();
    } catch (err) {
      this.showToast(err.message, "error");
    }
  },

  /* ==========================================================================
     MANTENIMIENTO Y RESPALDO DE BASE DE DATOS (EXPORTAR / IMPORTAR)
     ========================================================================== */
  async exportDatabase() {
    const btn = document.getElementById("btn-export-db");
    const originalHtml = btn ? btn.innerHTML : "";
    try {
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle><path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path></svg>
          Preparando respaldo...
        `;
      }
      this.showToast("Generando respaldo de la base de datos...", "info");

      const res = await fetch("/api/admin/database/export");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Error al descargar la base de datos");
      }

      // Obtener nombre sugerido por el backend
      let filename = "eemm_backup.db";
      const disposition = res.headers.get("content-disposition");
      if (disposition && disposition.indexOf("filename=") !== -1) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, "");
        }
      }

      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      a.remove();

      this.showToast("Copia de seguridad descargada exitosamente", "success");
    } catch (err) {
      console.error("Error exportando base de datos:", err);
      this.showToast(err.message || "Error al generar respaldo", "error");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = originalHtml;
      }
    }
  },

  onDatabaseFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    const label = document.getElementById("db-file-label");
    const btnImport = document.getElementById("btn-import-db");

    if (!file) {
      if (label) label.textContent = "📁 Haz clic para seleccionar archivo (.db o .sql)";
      if (btnImport) btnImport.disabled = true;
      return;
    }

    const sizeKb = (file.size / 1024).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${sizeKb} KB`;

    if (label) {
      label.innerHTML = `<strong>${file.name}</strong> <span style="opacity:0.75;">(${sizeStr})</span>`;
    }
    if (btnImport) {
      btnImport.disabled = false;
    }
  },

  async importDatabase() {
    const fileInput = document.getElementById("db-file-input");
    const file = fileInput && fileInput.files && fileInput.files[0];

    if (!file) {
      this.showToast("Por favor selecciona un archivo de base de datos (.db o .sql)", "error");
      return;
    }

    const confirmed = window.confirm(
      `⚠️ ATENCIÓN: ¿Estás seguro de que deseas restaurar la base de datos con el archivo "${file.name}"?\n\nEsta acción reemplazará todos los datos actuales del sistema. Se creará automáticamente un respaldo previo de seguridad.`
    );
    if (!confirmed) return;

    const btn = document.getElementById("btn-import-db");
    const originalHtml = btn ? btn.innerHTML : "";

    try {
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite;"><circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle><path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path></svg>
          Restaurando y verificando...
        `;
      }
      this.showToast("Restaurando base de datos, por favor espera...", "info");

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/database/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Error al restaurar la base de datos");
      }

      let summary = "¡Base de datos restaurada con éxito!";
      if (data.stats) {
        summary += ` (${data.stats.usuarios || 0} usuarios, ${data.stats.equipos || 0} equipos, ${data.stats.chequeos || 0} chequeos)`;
      }
      this.showToast(summary, "success");

      // Resetear selector
      fileInput.value = "";
      const label = document.getElementById("db-file-label");
      if (label) label.textContent = "📁 Haz clic para seleccionar archivo (.db o .sql)";

      // Recargar métricas y datos del panel
      await this.loadAdminDashboard();
      if (typeof this.loadCatalogos === "function") this.loadCatalogos();
    } catch (err) {
      console.error("Error restaurando base de datos:", err);
      this.showToast(err.message || "Error al restaurar base de datos", "error");
    } finally {
      if (btn) {
        btn.disabled = !(fileInput && fileInput.files && fileInput.files.length > 0);
        btn.innerHTML = originalHtml;
      }
    }
  },

  /* ==========================================================================
     INVENTARIO BODEGA: RACKS FÍSICOS, ESTANTES Y REPISAS CON CUADROS
     ========================================================================== */
  async loadInventario() {
    try {
      const qInput = document.getElementById("inventario-search");
      const q = qInput ? qInput.value.trim() : "";
      const estadoSelect = document.getElementById("inventario-filtro-estado");
      const estado = estadoSelect ? estadoSelect.value : "";

      // 1. Cargar resumen de estantes si aún no existe
      if (!this.estantesSummary || this.estantesSummary.length === 0) {
        try {
          const resEst = await fetch("/api/inventario/estanterias");
          if (resEst.ok) {
            this.estantesSummary = await resEst.json();
            this.estanteMap = {};
            this.estantesSummary.forEach(e => {
              this.estanteMap[e.id_estanteria] = e;
            });
          }
        } catch (e) {
          console.warn("No se pudo cargar resumen de estantes:", e);
        }
      }

      // 2. Cargar cajas de inventario (hasta 500)
      let url = `/api/inventario?limit=500`;
      if (q) url += `&q=${encodeURIComponent(q)}`;
      if (estado) url += `&estado=${encodeURIComponent(estado)}`;
      if (this.selectedEstante && this.selectedEstante !== "all") {
        url += `&estanteria=${encodeURIComponent(this.selectedEstante)}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error("Error cargando inventario");
      const data = await res.json();
      this.inventarioData = data;

      // 3. Actualizar KPIs de Bodega
      const totalCajas = data.length;
      const totalUnidades = data.reduce((acc, it) => acc + (it.cantidad || 0), 0);
      const stockBajo = data.filter(it => it.estado !== "OK").length;
      const totalEstantes = new Set(data.map(it => it.estanteria_id)).size;

      const kpiCajas = document.getElementById("inv-kpi-total-cajas");
      if (kpiCajas) kpiCajas.textContent = totalCajas.toLocaleString("es-CL");

      const kpiUnidades = document.getElementById("inv-kpi-total-unidades");
      if (kpiUnidades) kpiUnidades.textContent = totalUnidades.toLocaleString("es-CL");

      const kpiStockBajo = document.getElementById("inv-kpi-stock-bajo");
      if (kpiStockBajo) {
        kpiStockBajo.textContent = stockBajo.toLocaleString("es-CL");
        kpiStockBajo.style.color = stockBajo > 0 ? "var(--warning)" : "var(--success)";
      }

      const kpiEstantes = document.getElementById("inv-kpi-estantes");
      if (kpiEstantes) kpiEstantes.textContent = totalEstantes;

      // 4. Renderizar barra de Pills de Estantes
      this.renderEstantesPills();

      // 5. Renderizar vista de Racks / Repisas Físicas
      this.renderInventarioRacks(data);

      // 6. Renderizar vista de Tabla Tradicional
      this.renderInventarioTable(data);

    } catch (e) {
      console.error("Error cargando inventario:", e);
    }
  },

  renderEstantesPills() {
    const container = document.getElementById("inventario-estantes-pills");
    if (!container) return;

    if (!this.estantesSummary || this.estantesSummary.length === 0) return;

    let html = `
      <button type="button" class="estante-pill ${this.selectedEstante === 'all' ? 'active' : ''}" onclick="app.filterInventarioByEstante('all')">
        Todos los Estantes
        <span class="pill-count">${this.estantesSummary.length}</span>
      </button>
    `;

    this.estantesSummary.forEach(e => {
      const isAct = this.selectedEstante === e.id_estanteria ? 'active' : '';
      html += `
        <button type="button" class="estante-pill ${isAct}" onclick="app.filterInventarioByEstante('${e.id_estanteria}')" title="${e.nombre} (${e.total_cajas} cajas)">
          ${e.nombre}
          <span class="pill-count">${e.total_cajas}</span>
        </button>
      `;
    });

    container.innerHTML = html;
  },

  filterInventarioByEstante(estanteId) {
    this.selectedEstante = estanteId;
    this.loadInventario();
  },

  setInventarioView(viewName) {
    this.inventarioView = viewName;
    const btnRacks = document.getElementById("btn-toggle-racks");
    const btnTable = document.getElementById("btn-toggle-table");
    const viewRacks = document.getElementById("inventario-racks-view");
    const viewTable = document.getElementById("inventario-table-view");

    if (viewName === "racks") {
      btnRacks.classList.add("active");
      btnTable.classList.remove("active");
      viewRacks.style.display = "flex";
      viewTable.style.display = "none";
    } else {
      btnTable.classList.add("active");
      btnRacks.classList.remove("active");
      viewTable.style.display = "block";
      viewRacks.style.display = "none";
    }
  },

  renderInventarioRacks(data) {
    const container = document.getElementById("inventario-racks-view");
    if (!container) return;

    if (!data || data.length === 0) {
      container.innerHTML = `
        <div class="panel" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 0.5rem; opacity: 0.6;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
          <p style="font-weight: 600; font-size: 0.95rem; margin-bottom: 0.25rem;">No se encontraron cajas de insumos</p>
          <small style="color: var(--text-tertiary);">Prueba ajustando los términos de búsqueda o el filtro de estado</small>
        </div>
      `;
      return;
    }

    // Agrupar cajas por estanteria_id
    const estantesMap = new Map();
    data.forEach(item => {
      const eid = item.estanteria_id;
      if (!estantesMap.has(eid)) {
        estantesMap.set(eid, []);
      }
      estantesMap.get(eid).push(item);
    });

    let racksHtml = "";

    // Ordenar los estantes por su número asignado
    const sortedEstantes = Array.from(estantesMap.entries()).sort((a, b) => {
      const infoA = this.estanteMap[a[0]] || {};
      const infoB = this.estanteMap[b[0]] || {};
      return (infoA.numero || 999) - (infoB.numero || 999);
    });

    sortedEstantes.forEach(([eid, cajas]) => {
      const info = this.estanteMap[eid] || {
        numero: "?",
        nombre: `Estante ${eid}`,
        total_cajas: cajas.length,
        total_stock: cajas.reduce((sum, c) => sum + (c.cantidad || 0), 0)
      };

      const estanteCajasCount = cajas.length;
      const estanteStockCount = cajas.reduce((sum, c) => sum + (c.cantidad || 0), 0);

      // Agrupar cajas por seccion_id (Repisas)
      const repisasMap = new Map();
      cajas.forEach(c => {
        const sid = c.seccion_id || "sin_seccion";
        if (!repisasMap.has(sid)) {
          repisasMap.set(sid, []);
        }
        repisasMap.get(sid).push(c);
      });

      // Ordenar repisas (sec_1, sec_2, sec_3, sec_4)
      const sortedRepisas = Array.from(repisasMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

      let repisasHtml = "";

      sortedRepisas.forEach(([sid, repisaCajas]) => {
        // Obtener número de repisa
        let repisaNum = 1;
        if (sid.includes("_sec_")) {
          const part = sid.split("_sec_")[1];
          repisaNum = parseInt(part, 10) || 1;
        }

        let repisaTitle = `Repisa ${repisaNum}`;
        if (repisaNum === 1) repisaTitle += " (Nivel Superior)";
        else if (repisaNum === 2) repisaTitle += " (Nivel Medio)";
        else if (repisaNum === 3) repisaTitle += " (Nivel Inferior)";
        else if (repisaNum === 4) repisaTitle += " (Nivel Base)";

        // Renderizar cuadros (cajas) de esta repisa
        const boxesHtml = repisaCajas.map(box => {
          const isBajo = box.estado !== "OK";
          const statusBadge = isBajo
            ? `<span class="badge" style="background:var(--warning-subtle); color:var(--warning); font-size:0.68rem; font-weight:700;">STOCK BAJO</span>`
            : `<span class="badge badge-success" style="font-size:0.68rem; font-weight:700;">OK</span>`;

          const boxJson = JSON.stringify(box).replace(/"/g, '&quot;');

          return `
            <div class="box-item ${isBajo ? 'stock-bajo' : ''}" onclick="app.openBoxModal(${boxJson})" title="Clic para ver detalle de la caja">
              <div class="box-header">
                <span class="box-id">${box.id_caja}</span>
                ${statusBadge}
              </div>

              <div class="box-title" title="${box.nombre_caja}">
                ${box.nombre_caja}
              </div>

              <div class="box-body">
                <div>
                  <span class="box-stock-val">${box.cantidad}</span>
                  <span class="box-stock-unit">unidades</span>
                </div>
                ${box.barcode ? `
                  <div class="box-barcode" title="Código de barras: ${box.barcode}">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="7" y1="8" x2="7" y2="16"></line><line x1="10" y1="8" x2="10" y2="16"></line><line x1="14" y1="8" x2="14" y2="16"></line><line x1="17" y1="8" x2="17" y2="16"></line></svg>
                    <span>${box.barcode}</span>
                  </div>
                ` : `<span style="font-size:0.68rem; color:var(--text-tertiary);">S/C</span>`}
              </div>

              <div class="box-footer">
                <span>📍 E${info.numero || 1} • R${repisaNum}</span>
                <div style="display:flex; gap:3px; align-items:center;">
                  <button type="button" class="btn btn-outline btn-sm" style="font-size:0.65rem; padding:1px 5px;" onclick="event.stopPropagation(); app.openIngresoStockModal('${box.id_caja}')" title="Ingresar stock">
                    +Stock
                  </button>
                  <button type="button" class="btn btn-outline-danger btn-sm" style="font-size:0.65rem; padding:1px 5px;" onclick="event.stopPropagation(); app.deleteInsumo('${box.id_caja}', '${(box.nombre_caja || '').replace(/'/g, "\\'")}')" title="Eliminar producto">
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join("");

        repisasHtml += `
          <div class="shelf-level">
            <div class="shelf-header">
              <div class="shelf-tag">
                <span class="shelf-tag-icon">${repisaNum}</span>
                <span>${repisaTitle}</span>
              </div>
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <span class="badge badge-subtle" style="font-size:0.7rem;">${repisaCajas.length} caja(s)</span>
                <button type="button" class="btn btn-outline btn-sm" style="font-size:0.7rem; padding:2px 7px;" onclick="event.stopPropagation(); app.openNewInsumoModal('${eid}', '${repisaNum}')" title="Crear un producto directamente en esta repisa">
                  + Insumo aquí
                </button>
              </div>
            </div>

            <div class="boxes-grid">
              ${boxesHtml}
            </div>

            <div class="shelf-beam"></div>
          </div>
        `;
      });

      racksHtml += `
        <div class="rack-card">
          <div class="rack-header">
            <div class="rack-title-box">
              <div class="rack-badge-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
              </div>
              <div>
                <h3 class="rack-title">${info.nombre}</h3>
                <p class="rack-subtitle">Estantería hospitalaria #${info.numero} (${eid})</p>
              </div>
            </div>

            <div class="rack-stats-box">
              <span class="badge badge-tecnico">${estanteCajasCount} cajas</span>
              <span class="badge badge-success">${estanteStockCount} un. stock</span>
            </div>
          </div>

          <div class="rack-shelves">
            ${repisasHtml}
          </div>
        </div>
      `;
    });

    container.innerHTML = racksHtml;
  },

  renderInventarioTable(data) {
    const tbody = document.getElementById("inventario-tbody");
    if (!tbody) return;
    tbody.innerHTML = "";

    if (!data || data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:1.5rem; color:var(--text-muted);">No se encontraron cajas de insumos.</td></tr>`;
      return;
    }

    data.forEach((inv) => {
      const tr = document.createElement("tr");
      const statusBadge = inv.estado === "OK" 
        ? `<span class="badge badge-success">OK</span>`
        : `<span class="badge" style="background:var(--warning-subtle); color:var(--warning);">STOCK BAJO</span>`;

      const info = this.estanteMap[inv.estanteria_id] || { numero: "?", nombre: inv.estanteria_id };
      let repisaNum = 1;
      if (inv.seccion_id && inv.seccion_id.includes("_sec_")) {
        repisaNum = parseInt(inv.seccion_id.split("_sec_")[1], 10) || 1;
      }

      const boxJson = JSON.stringify(inv).replace(/"/g, '&quot;');

      tr.innerHTML = `
        <td><code>${inv.id_caja}</code></td>
        <td><strong>${inv.nombre_caja}</strong></td>
        <td><span style="font-size:1.05rem; font-weight:700; color:var(--primary);">${inv.cantidad}</span> <span style="font-size:0.75rem; color:var(--text-tertiary);">un.</span></td>
        <td>
          <div style="font-weight:600; font-size:0.8rem;">Estante #${info.numero || 1}</div>
          <div style="font-size:0.7rem; color:var(--text-tertiary);">Repisa ${repisaNum}</div>
        </td>
        <td><small>${inv.barcode || "S/C"}</small></td>
        <td>${statusBadge}</td>
        <td class="col-actions">
          <div style="display:flex; gap:0.35rem; justify-content:center;">
            <button class="btn btn-outline btn-sm" onclick="app.openBoxModal(${boxJson})" title="Ver ficha completa">
              Ver
            </button>
            <button class="btn btn-outline btn-sm" onclick="app.openIngresoStockModal('${inv.id_caja}')" title="Ingresar stock">
              +Stock
            </button>
            <button class="btn btn-outline-danger btn-sm" onclick="app.deleteInsumo('${inv.id_caja}', '${(inv.nombre_caja || '').replace(/'/g, "\\'")}')" title="Eliminar producto">
              🗑️
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  openBoxModal(box) {
    const modal = document.getElementById("modal-caja");
    if (!modal) return;

    const info = this.estanteMap[box.estanteria_id] || { numero: 1, nombre: `Estante #${box.estanteria_id}` };
    let repisaNum = 1;
    if (box.seccion_id && box.seccion_id.includes("_sec_")) {
      repisaNum = parseInt(box.seccion_id.split("_sec_")[1], 10) || 1;
    }

    let repisaNombre = `Repisa ${repisaNum}`;
    if (repisaNum === 1) repisaNombre += " (Nivel Superior)";
    else if (repisaNum === 2) repisaNombre += " (Nivel Medio)";
    else if (repisaNum === 3) repisaNombre += " (Nivel Inferior)";
    else if (repisaNum === 4) repisaNombre += " (Nivel Base)";

    const isBajo = box.estado !== "OK";
    const statusBadge = isBajo
      ? `<span class="badge" style="background:var(--warning-subtle); color:var(--warning); font-weight:700;">STOCK BAJO</span>`
      : `<span class="badge badge-success" style="font-weight:700;">STOCK ÓPTIMO (OK)</span>`;

    const boxJson = JSON.stringify(box).replace(/"/g, '&quot;');
    const safeNombre = (box.nombre_caja || '').replace(/'/g, "\\'");

    document.getElementById("modal-caja-title").textContent = box.nombre_caja;
    document.getElementById("modal-caja-subtitle").textContent = `Identificador de Caja: ${box.id_caja}`;

    const body = document.getElementById("modal-caja-body");
    body.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 1rem;">
        <!-- Ubicación Física Destacada -->
        <div style="background: var(--primary-subtle); border: 1px solid var(--primary-border); border-radius: var(--radius-lg); padding: 1rem;">
          <div style="font-size: 0.75rem; text-transform: uppercase; font-weight: 700; color: var(--primary); letter-spacing: 0.05em; margin-bottom: 0.35rem;">
            📍 Ubicación Asignada en Bodega
          </div>
          <div style="display: flex; gap: 1.5rem; align-items: center; margin-top: 0.25rem;">
            <div>
              <div style="font-size: 0.72rem; color: var(--text-secondary);">Estantería</div>
              <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary);">${info.nombre}</div>
            </div>
            <div style="width: 1px; height: 35px; background: var(--primary-border);"></div>
            <div>
              <div style="font-size: 0.72rem; color: var(--text-secondary);">Nivel / Estante</div>
              <div style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary);">${repisaNombre}</div>
            </div>
          </div>
        </div>

        <!-- Ficha de Stock y Códigos -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <div style="background: var(--bg-subtle); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem;">
            <div style="font-size: 0.72rem; color: var(--text-tertiary);">Cantidad en Stock</div>
            <div style="font-size: 1.45rem; font-weight: 700; color: var(--primary);">${box.cantidad} <span style="font-size: 0.8rem; font-weight: 500; color: var(--text-secondary);">unidades</span></div>
          </div>

          <div style="background: var(--bg-subtle); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem;">
            <div style="font-size: 0.72rem; color: var(--text-tertiary);">Estado del Stock</div>
            <div style="margin-top: 0.35rem;">${statusBadge}</div>
          </div>
        </div>

        <!-- Sección Descontar Stock / Registrar Salida -->
        <div style="background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); padding: 0.9rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem;">
            <div style="font-weight: 700; font-size: 0.85rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.4rem;">
              <span style="font-size: 1rem;">📉</span> Descontar Cantidades / Registrar Salida
            </div>
            <span class="badge" style="background: var(--bg-subtle); color: var(--text-secondary); font-size: 0.7rem;">Stock actual: <strong>${box.cantidad}</strong></span>
          </div>

          ${box.cantidad > 0 ? `
            <div style="display: flex; flex-direction: column; gap: 0.6rem;">
              <div style="display: grid; grid-template-columns: 110px 1fr; gap: 0.5rem; align-items: start;">
                <div>
                  <label for="descuento-cant-${box.id_caja}" style="font-size: 0.72rem; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 3px;">
                    Descontar (un.):
                  </label>
                  <input type="number" id="descuento-cant-${box.id_caja}" class="form-control" min="1" max="${box.cantidad}" value="1" style="height: 36px; font-size: 0.95rem; font-weight: 700; text-align: center;">
                </div>
                <div>
                  <label for="descuento-razon-${box.id_caja}" style="font-size: 0.72rem; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 3px;">
                    Razón / Motivo de la salida: <span style="color: var(--danger, #ef4444);">*</span>
                  </label>
                  <input type="text" id="descuento-razon-${box.id_caja}" class="form-control" placeholder="Ej: Utilizado en reparación de monitor Pabellón 2, merma..." style="height: 36px; font-size: 0.825rem;" onkeydown="if(event.key==='Enter') app.descontarStockInsumo('${box.id_caja}')">
                </div>
              </div>

              <div style="display: flex; justify-content: flex-end; align-items: center; gap: 0.5rem; margin-top: 0.2rem;">
                <button type="button" id="btn-descontar-${box.id_caja}" class="btn btn-warning btn-sm" onclick="app.descontarStockInsumo('${box.id_caja}')" style="display: inline-flex; align-items: center; gap: 0.4rem; font-weight: 600;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                  Aplicar Descuento
                </button>
              </div>
            </div>
          ` : `
            <div style="padding: 0.55rem 0.75rem; background: var(--warning-subtle); color: var(--warning); border-radius: var(--radius-md); font-size: 0.775rem; font-weight: 600;">
              ⚠️ Insumo sin stock (0 unidades disponibles). No es posible realizar descuentos.
            </div>
          `}

          <!-- Historial de salidas / descuentos -->
          <div style="margin-top: 0.85rem; padding-top: 0.6rem; border-top: 1px dashed var(--border-subtle);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
              <span style="font-size: 0.7rem; font-weight: 700; color: var(--text-tertiary); text-transform: uppercase; letter-spacing: 0.05em;">
                Historial de Salidas / Descuentos:
              </span>
            </div>
            <div id="historial-salidas-${box.id_caja}" style="max-height: 120px; overflow-y: auto; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.75rem;">
              <div style="color: var(--text-tertiary); font-style: italic; padding: 0.2rem 0;">Cargando historial de salidas...</div>
            </div>
          </div>
        </div>

        <!-- Detalles de Código y Referencias -->
        <div style="border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem; font-size: 0.825rem; display: flex; flex-direction: column; gap: 0.45rem;">
          <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border-subtle); padding-bottom: 0.4rem;">
            <span style="color: var(--text-tertiary);">Código de Barras (EAN):</span>
            <strong>${box.barcode || "Sin código de barras registrado"}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border-subtle); padding-bottom: 0.4rem;">
            <span style="color: var(--text-tertiary);">Código Interno Estante:</span>
            <code>${box.estanteria_id}</code>
          </div>
          <div style="display: flex; justify-content: space-between; border-bottom: 1px dashed var(--border-subtle); padding-bottom: 0.4rem;">
            <span style="color: var(--text-tertiary);">Código Sección:</span>
            <code>${box.seccion_id}</code>
          </div>
          ${box.finicio ? `
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-tertiary);">Fecha Inicio:</span>
              <span>${box.finicio}</span>
            </div>
          ` : ""}
          ${box.ftermino ? `
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-tertiary);">Fecha Término / Venc.:</span>
              <span>${box.ftermino}</span>
            </div>
          ` : ""}
        </div>

        <!-- Botones de Acción de la Ficha -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid var(--border-subtle); gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="btn btn-outline-danger btn-sm" onclick="app.deleteInsumo('${box.id_caja}', '${safeNombre}')" title="Eliminar permanentemente este producto">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            Eliminar
          </button>
          
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <button type="button" class="btn btn-outline btn-sm" onclick="app.openIngresoStockModal('${box.id_caja}')" title="Sumar stock a este producto">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Ingresar Stock
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick='app.openEditInsumoModal(${boxJson})' title="Editar información o ubicación">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              Editar
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="app.closeCajaModal()">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add("active");
    this.loadMovimientosInsumo(box.id_caja);
  },

  closeCajaModal() {
    const modal = document.getElementById("modal-caja");
    if (modal) modal.classList.remove("active");
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  async loadMovimientosInsumo(idCaja) {
    const container = document.getElementById(`historial-salidas-${idCaja}`);
    if (!container) return;
    try {
      const res = await fetch(`/api/inventario/${encodeURIComponent(idCaja)}/movimientos`);
      if (res.status === 404) {
        container.innerHTML = `
          <div style="color: var(--text-tertiary); font-style: italic; padding: 0.2rem 0; font-size: 0.73rem;">
            Sin historial registrado aún en el servidor.
          </div>
        `;
        return;
      }
      if (!res.ok) throw new Error("Error cargando historial");
      const movs = await res.json();
      if (!movs || movs.length === 0) {
        container.innerHTML = `
          <div style="color: var(--text-tertiary); font-style: italic; padding: 0.2rem 0;">
            No se registran salidas ni descuentos previos para este insumo.
          </div>
        `;
        return;
      }
      container.innerHTML = movs.map(m => `
        <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 0.35rem 0.55rem; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
          <div style="display: flex; flex-direction: column; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 0.4rem; font-weight: 600; color: var(--danger, #ef4444);">
              <span>-${m.cantidad} un.</span>
              <span style="font-weight: 500; color: var(--text-primary); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${this.escapeHtml(m.razon || '')}">
                ${this.escapeHtml(m.razon || 'Sin motivo')}
              </span>
            </div>
            <div style="font-size: 0.68rem; color: var(--text-tertiary);">
              Por: <strong>${this.escapeHtml(m.usuario || 'Técnico')}</strong> · Stock: ${m.stock_anterior ?? '?'} → ${m.stock_nuevo ?? '?'}
            </div>
          </div>
          <div style="font-size: 0.68rem; color: var(--text-tertiary); white-space: nowrap; text-align: right;">
            ${m.fecha_fmt || m.fecha || ''}
          </div>
        </div>
      `).join('');
    } catch (err) {
      console.warn("Aviso al cargar movimientos:", err);
      container.innerHTML = `
        <div style="color: var(--text-tertiary); font-style: italic; padding: 0.2rem 0; font-size: 0.73rem;">
          Historial no disponible temporalmente.
        </div>
      `;
    }
  },

  async descontarStockInsumo(idCaja) {
    const cantInput = document.getElementById(`descuento-cant-${idCaja}`);
    const razonInput = document.getElementById(`descuento-razon-${idCaja}`);
    const btn = document.getElementById(`btn-descontar-${idCaja}`);

    if (!cantInput || !razonInput) return;

    const cantidad = parseInt(cantInput.value, 10);
    const razon = razonInput.value.trim();

    if (isNaN(cantidad) || cantidad <= 0) {
      this.showToast("La cantidad a descontar debe ser mayor a 0", "error");
      cantInput.focus();
      return;
    }

    if (!razon) {
      this.showToast("Debe especificar la razón o motivo del descuento", "warning");
      razonInput.focus();
      return;
    }

    const maxStock = parseInt(cantInput.getAttribute("max") || "999999", 10);
    if (cantidad > maxStock) {
      this.showToast(`No puede descontar más del stock actual (${maxStock} un.)`, "error");
      cantInput.focus();
      return;
    }

    const usuario = (this.currentUser && (this.currentUser.nombre || this.currentUser.username)) || "Técnico EEMM";

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner-border spinner-border-sm" style="width:12px;height:12px;border-width:2px;"></span> Descontando...`;
    }

    try {
      const res = await fetch(`/api/inventario/${encodeURIComponent(idCaja)}/descuento`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cantidad: cantidad,
          razon: razon,
          usuario: usuario
        })
      });

      let data = null;
      try {
        data = await res.json();
      } catch (e) {
        // En caso de respuesta HTML o error de proxy
      }

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("El servidor en la nube aún no se ha actualizado con la función de descuento (404 Not Found). Es necesario pulsar 'Deploy' en el panel de Coolify.");
        }
        throw new Error((data && data.detail) || `Error del servidor (${res.status}) al procesar el descuento`);
      }

      this.showToast(`Se descontaron ${cantidad} un. correctamente`, "success");

      // Actualizar datos locales de inventario si existen
      if (this.inventarioData && Array.isArray(this.inventarioData)) {
        const idx = this.inventarioData.findIndex(i => i.id_caja === idCaja);
        if (idx !== -1 && data && data.caja) {
          this.inventarioData[idx] = { ...this.inventarioData[idx], ...data.caja };
        }
      }

      // Limpiar resumen de estantes para forzar recálculo
      this.estantesSummary = [];

      // Reabrir modal de la caja con los datos actualizados
      if (data && data.caja) {
        this.openBoxModal(data.caja);
      } else {
        this.closeCajaModal();
      }

      // Refrescar inventario en segundo plano
      if (typeof this.loadInventario === "function") {
        await this.loadInventario();
      }
      if (typeof this.renderRack === "function") {
        this.renderRack();
      }
    } catch (err) {
      console.error("Error al descontar stock:", err);
      this.showToast(err.message || "Error al procesar el descuento", "error");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          Aplicar Descuento
        `;
      }
    }
  },

  /* ==========================================================================
     CRUD DE INSUMOS / PRODUCTOS DE BODEGA
     ========================================================================== */
  populateEstanteriaSelect(selectId, selectedValue = null) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = "";

    const estantes = (this.estantesSummary && this.estantesSummary.length > 0)
      ? this.estantesSummary
      : Object.values(this.estanteMap);

    if (estantes.length === 0) {
      for (let i = 1; i <= 16; i++) {
        const opt = document.createElement("option");
        opt.value = `shelf_${i}`;
        opt.textContent = `Estante #${i}`;
        select.appendChild(opt);
      }
      return;
    }

    const sorted = [...estantes].sort((a, b) => (a.numero || 0) - (b.numero || 0));

    sorted.forEach(e => {
      const opt = document.createElement("option");
      opt.value = e.id_estanteria;
      opt.textContent = e.nombre || `Estante #${e.numero}`;
      if (selectedValue && e.id_estanteria === selectedValue) {
        opt.selected = true;
      }
      select.appendChild(opt);
    });
  },

  openNewInsumoModal(defaultEstante = null, defaultRepisa = null, defaultBarcode = null) {
    const form = document.getElementById("form-insumo");
    if (form) form.reset();

    const title = document.getElementById("modal-form-insumo-title");
    if (title) title.textContent = "Crear Nuevo Insumo / Caja";

    document.getElementById("insumo-edit-id").value = "";
    document.getElementById("btn-save-insumo").textContent = "Crear Producto";

    this.populateEstanteriaSelect("insumo-estanteria", defaultEstante);

    if (defaultRepisa) {
      const repisaSelect = document.getElementById("insumo-repisa");
      if (repisaSelect) repisaSelect.value = String(defaultRepisa);
    }

    document.getElementById("insumo-cantidad").value = "1";
    document.getElementById("insumo-estado").value = "OK";
    document.getElementById("insumo-barcode").value = defaultBarcode || "";

    const modal = document.getElementById("modal-form-insumo");
    if (modal) modal.classList.add("active");

    setTimeout(() => {
      const nombreInput = document.getElementById("insumo-nombre");
      if (nombreInput) nombreInput.focus();
    }, 200);
  },

  closeInsumoModal() {
    const modal = document.getElementById("modal-form-insumo");
    if (modal) modal.classList.remove("active");
  },

  openEditInsumoModal(box) {
    if (typeof box === "string") {
      box = this.inventarioData.find(b => b.id_caja === box);
    }
    if (!box) return;

    this.closeCajaModal();

    const title = document.getElementById("modal-form-insumo-title");
    if (title) title.textContent = `Editar Insumo: ${box.nombre_caja}`;

    document.getElementById("insumo-edit-id").value = box.id_caja;
    document.getElementById("insumo-nombre").value = box.nombre_caja || "";
    document.getElementById("insumo-cantidad").value = box.cantidad || 0;
    document.getElementById("insumo-estado").value = box.estado || "OK";
    document.getElementById("insumo-barcode").value = box.barcode || "";

    this.populateEstanteriaSelect("insumo-estanteria", box.estanteria_id);

    let repisaNum = "1";
    if (box.seccion_id && box.seccion_id.includes("_sec_")) {
      repisaNum = box.seccion_id.split("_sec_")[1];
    }
    const repSelect = document.getElementById("insumo-repisa");
    if (repSelect) repSelect.value = repisaNum;

    document.getElementById("btn-save-insumo").textContent = "Guardar Cambios";

    const modal = document.getElementById("modal-form-insumo");
    if (modal) modal.classList.add("active");
  },

  async saveInsumo(event) {
    event.preventDefault();

    const editId = document.getElementById("insumo-edit-id").value;
    const nombre = document.getElementById("insumo-nombre").value.trim();
    const estanteriaId = document.getElementById("insumo-estanteria").value;
    const repisa = document.getElementById("insumo-repisa").value;
    const cantidad = parseInt(document.getElementById("insumo-cantidad").value, 10) || 0;
    const estado = document.getElementById("insumo-estado").value;
    const barcode = document.getElementById("insumo-barcode").value.trim();

    if (!nombre) {
      this.showToast("El nombre del insumo es obligatorio", "error");
      return;
    }

    const payload = {
      nombre_caja: nombre,
      cantidad: cantidad,
      estanteria_id: estanteriaId,
      seccion_id: `${estanteriaId}_sec_${repisa}`,
      barcode: barcode || null,
      estado: estado
    };

    const saveBtn = document.getElementById("btn-save-insumo");
    saveBtn.disabled = true;

    try {
      let res;
      if (editId) {
        res = await fetch(`/api/inventario/${encodeURIComponent(editId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch("/api/inventario", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Error al guardar producto");
      }

      this.showToast(editId ? "Producto actualizado correctamente" : "Producto registrado exitosamente en bodega", "success");
      this.closeInsumoModal();

      this.estantesSummary = [];
      await this.loadInventario();

    } catch (err) {
      console.error("Error guardando producto:", err);
      this.showToast(err.message, "error");
    } finally {
      saveBtn.disabled = false;
    }
  },

  openIngresoStockModal(defaultBoxId = null) {
    const select = document.getElementById("ingreso-select-caja");
    if (!select) return;
    select.innerHTML = "";

    const sorted = [...this.inventarioData].sort((a, b) => (a.nombre_caja || "").localeCompare(b.nombre_caja || ""));

    if (sorted.length === 0) {
      this.showToast("No hay insumos disponibles para ingresar stock", "warning");
      return;
    }

    sorted.forEach(box => {
      const opt = document.createElement("option");
      opt.value = box.id_caja;
      const shelfInfo = this.estanteMap[box.estanteria_id];
      const shelfText = shelfInfo ? `Estante #${shelfInfo.numero}` : box.estanteria_id;
      opt.textContent = `${box.nombre_caja} (Stock actual: ${box.cantidad} un. | ${shelfText})`;
      if (defaultBoxId && box.id_caja === defaultBoxId) {
        opt.selected = true;
      }
      select.appendChild(opt);
    });

    document.getElementById("ingreso-cantidad").value = "1";

    const modal = document.getElementById("modal-ingreso-stock");
    if (modal) modal.classList.add("active");
  },

  closeIngresoStockModal() {
    const modal = document.getElementById("modal-ingreso-stock");
    if (modal) modal.classList.remove("active");
  },

  async submitIngresoStock(event) {
    event.preventDefault();

    const boxId = document.getElementById("ingreso-select-caja").value;
    const cantidad = parseInt(document.getElementById("ingreso-cantidad").value, 10);

    if (!boxId) {
      this.showToast("Selecciona un producto para ingresar stock", "error");
      return;
    }
    if (isNaN(cantidad) || cantidad <= 0) {
      this.showToast("La cantidad a sumar debe ser mayor a 0", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-ingreso");
    submitBtn.disabled = true;

    try {
      const res = await fetch(`/api/inventario/${encodeURIComponent(boxId)}/ingreso`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: cantidad })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Error al sumar stock");
      }

      const data = await res.json();
      this.showToast(`Stock actualizado exitosamente (+${cantidad} un.). Total ahora: ${data.caja.cantidad} un.`, "success");
      this.closeIngresoStockModal();
      this.closeCajaModal();

      this.estantesSummary = [];
      await this.loadInventario();

    } catch (err) {
      console.error("Error ingresando stock:", err);
      this.showToast(err.message, "error");
    } finally {
      submitBtn.disabled = false;
    }
  },

  async deleteInsumo(idCaja, nombreCaja) {
    if (!confirm(`¿Estás seguro de que deseas eliminar permanentemente el producto "${nombreCaja}" (${idCaja}) de la bodega?\n\nEsta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/inventario/${encodeURIComponent(idCaja)}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Error al eliminar producto");
      }

      this.showToast(`Producto "${nombreCaja}" eliminado de bodega`, "info");
      this.closeCajaModal();

      this.estantesSummary = [];
      await this.loadInventario();

    } catch (err) {
      console.error("Error eliminando insumo:", err);
      this.showToast(err.message, "error");
    }
  },

  filterInventario() {
    this.loadInventario();
  },

  filterInventarioDebounced() {
    clearTimeout(this.debounceTimers.inv);
    this.debounceTimers.inv = setTimeout(() => this.loadInventario(), 300);
  },

  exportInventarioExcel() {
    const qInput = document.getElementById("inventario-search");
    const q = qInput ? qInput.value.trim() : "";
    const estadoSelect = document.getElementById("inventario-filtro-estado");
    const estado = estadoSelect ? estadoSelect.value : "";

    let url = "/api/inventario/export/excel";
    const params = new URLSearchParams();
    if (q) params.append("q", q);
    if (estado) params.append("estado", estado);
    if (this.selectedEstante && this.selectedEstante !== "all") {
      params.append("estanteria", this.selectedEstante);
    }
    const qs = params.toString();
    if (qs) url += `?${qs}`;

    this.showToast("Generando y descargando reporte Excel de bodega...", "info");
    window.location.href = url;
  },

  /* ==========================================================================
     SISTEMA DE ESCÁNER DE CÓDIGOS DE BARRA CON CÁMARA (BODEGA & ENTREGAS)
     ========================================================================== */
  async openBarcodeScanner(mode = "search") {
    this.scannerActiveMode = mode;
    this.scannerTorchActive = false;
    this.scannerZoomLevel = 1;
    this.scannerZoomStage = 1;

    const btnZoom = document.getElementById("btn-scanner-zoom");
    if (btnZoom) {
      btnZoom.textContent = "1x";
      btnZoom.style.background = "rgba(15, 23, 42, 0.75)";
    }

    // Actualizar títulos según modo
    const title = document.getElementById("scanner-modal-title");
    const subtitle = document.getElementById("scanner-modal-subtitle");
    const manualInput = document.getElementById("scanner-manual-input");

    if (title && subtitle) {
      if (mode === "form-insumo") {
        title.textContent = "Asignar Código al Insumo";
        subtitle.textContent = "Escanea el código para asociarlo al producto que estás editando";
      } else if (mode === "ingreso-stock") {
        title.textContent = "Escanear para Ingreso de Stock";
        subtitle.textContent = "Escanea el código para seleccionar el producto a reabastecer";
      } else if (mode === "entrega-accesorio") {
        title.textContent = "Escanear Accesorio para Entrega";
        subtitle.textContent = "Escanea el código del accesorio que se va a despachar";
      } else {
        title.textContent = "Escáner de Código de Barras";
        subtitle.textContent = "Apunta la cámara al código del insumo o producto";
      }
    }

    if (manualInput) {
      manualInput.value = "";
    }

    // Resetear overlay y contenedor de resultados
    const resBox = document.getElementById("scanner-result-container");
    if (resBox) {
      resBox.style.display = "none";
      resBox.innerHTML = "";
    }
    const guide = document.getElementById("scanner-overlay-guide");
    if (guide) guide.style.display = "flex";

    const modal = document.getElementById("modal-barcode-scanner");
    if (modal) modal.classList.add("active");

    // Iniciar cámara con alta definición y autofocus
    await this.startBarcodeCamera();
  },

  async startBarcodeCamera(deviceId = null) {
    if (typeof Html5Qrcode === "undefined") {
      this.showToast("La biblioteca de escaneo de cámara no está disponible.", "error");
      return;
    }

    const view = document.getElementById("barcode-scanner-view");
    if (!view) return;

    try {
      // Si ya hay un escáner activo, detenerlo limpiamente
      if (this.html5QrCodeScanner) {
        try {
          if (this.html5QrCodeScanner.isScanning) {
            await this.html5QrCodeScanner.stop();
          }
          this.html5QrCodeScanner.clear();
        } catch (e) {
          console.warn("Limpiando escáner previo:", e);
        }
        this.html5QrCodeScanner = null;
      }

      // Soporte completo de formatos de códigos de barras (1D clínicos/bodega y 2D)
      const formatsToSupport = typeof Html5QrcodeSupportedFormats !== "undefined"
        ? [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.CODABAR,
            Html5QrcodeSupportedFormats.DATA_MATRIX
          ]
        : undefined;

      // Instanciar con aceleración de hardware BarcodeDetector nativo de Chromium/Android si está disponible
      this.html5QrCodeScanner = new Html5Qrcode("barcode-scanner-view", {
        formatsToSupport: formatsToSupport,
        verbose: false,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true
        }
      });

      // Listar cámaras disponibles para botón de cambio
      try {
        const cameras = await Html5Qrcode.getCameras();
        this.scannerCameras = cameras || [];
        const btnSwitch = document.getElementById("btn-scanner-switch-cam");
        if (btnSwitch) {
          btnSwitch.style.display = this.scannerCameras.length > 1 ? "flex" : "none";
        }
      } catch (errCam) {
        console.warn("No se pudieron listar cámaras:", errCam);
      }

      // Configuración de Alta Definición (Full HD 1080p / 720p) y Enfoque Continuo
      const videoConstraints = deviceId
        ? {
            deviceId: { exact: deviceId },
            width: { min: 640, ideal: 1920, max: 3840 },
            height: { min: 480, ideal: 1080, max: 2160 },
            frameRate: { ideal: 30, min: 15 },
            focusMode: { ideal: "continuous" }
          }
        : {
            facingMode: { ideal: "environment" },
            width: { min: 640, ideal: 1920, max: 3840 },
            height: { min: 480, ideal: 1080, max: 2160 },
            frameRate: { ideal: 30, min: 15 },
            focusMode: { ideal: "continuous" }
          };

      const cameraConfig = deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: "environment" };

      // Escaneo en pantalla completa: SIN qrbox restrictivo para abarcar el 100% del visor de la cámara
      const scanConfig = {
        fps: 25,
        disableFlip: false,
        videoConstraints: videoConstraints
      };

      await this.html5QrCodeScanner.start(
        cameraConfig,
        scanConfig,
        (decodedText, decodedResult) => {
          this.onBarcodeScanSuccess(decodedText, decodedResult);
        },
        (errorMessage) => {
          // Frame sin código detectado, continuar normalmente
        }
      );

      // Optimizar track de cámara activa: Autofocus continuo, balance de blancos y zoom
      await this.optimizeActiveCameraTrack();

    } catch (err) {
      console.error("Error iniciando cámara para escaneo:", err);
      const hint = document.getElementById("scanner-hint-text");
      if (hint) {
        hint.textContent = "Permiso de cámara no concedido. Usa el campo manual.";
      }
      this.showToast("No se pudo acceder a la cámara en alta resolución. Revisa permisos o ingresa manual.", "warning");
    }
  },

  async optimizeActiveCameraTrack() {
    try {
      const videoElem = document.querySelector("#barcode-scanner-view video");
      if (!videoElem || !videoElem.srcObject) return;

      const tracks = videoElem.srcObject.getVideoTracks();
      if (!tracks || tracks.length === 0) return;

      const track = tracks[0];
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};
      const settings = track.getSettings ? track.getSettings() : {};

      console.log("Cámara activa optimizada:", settings.width, "x", settings.height, capabilities);

      const advanced = [];

      // 1. Autofocus continuo de máxima nitidez
      if (capabilities.focusMode && capabilities.focusMode.includes("continuous")) {
        advanced.push({ focusMode: "continuous" });
      }

      // 2. Control de exposición continuo automático
      if (capabilities.exposureMode && capabilities.exposureMode.includes("continuous")) {
        advanced.push({ exposureMode: "continuous" });
      }

      // 3. Balance de blancos continuo para mayor nitidez y contraste de códigos
      if (capabilities.whiteBalanceMode && capabilities.whiteBalanceMode.includes("continuous")) {
        advanced.push({ whiteBalanceMode: "continuous" });
      }

      // 4. Zoom de hardware si está disponible
      this.scannerZoomCapabilities = capabilities.zoom || null;
      const btnZoom = document.getElementById("btn-scanner-zoom");
      if (btnZoom) {
        btnZoom.style.display = "flex";
      }

      if (advanced.length > 0) {
        await track.applyConstraints({ advanced }).catch(err => {
          console.warn("Aviso al aplicar constraints avanzadas de enfoque:", err);
        });
      }

      // 5. Linterna / flash
      const btnTorch = document.getElementById("btn-scanner-torch");
      if (btnTorch) {
        btnTorch.style.display = capabilities.torch ? "flex" : "none";
      }

    } catch (e) {
      console.warn("Optimizando track de cámara:", e);
    }
  },

  async toggleScannerZoom() {
    try {
      const videoElem = document.querySelector("#barcode-scanner-view video");
      if (!videoElem || !videoElem.srcObject) return;

      const tracks = videoElem.srcObject.getVideoTracks();
      if (!tracks || tracks.length === 0) return;

      const track = tracks[0];
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};
      const btnZoom = document.getElementById("btn-scanner-zoom");

      // Niveles de zoom cíclicos: 1x -> 2x -> 3x -> 1x para captar códigos lejanos o pequeños
      if (!this.scannerZoomStage) {
        this.scannerZoomStage = 1;
      }
      this.scannerZoomStage = (this.scannerZoomStage % 3) + 1;

      if (capabilities.zoom) {
        const minZ = capabilities.zoom.min || 1;
        const maxZ = capabilities.zoom.max || 3;
        let targetZoom = minZ;
        if (this.scannerZoomStage === 2) {
          targetZoom = Math.min(2.0, maxZ);
        } else if (this.scannerZoomStage === 3) {
          targetZoom = Math.min(3.0, maxZ);
        }

        await track.applyConstraints({
          advanced: [{ zoom: targetZoom }]
        }).catch(err => console.warn("Zoom constraint error:", err));

        if (btnZoom) {
          btnZoom.textContent = `${this.scannerZoomStage}x`;
          btnZoom.style.background = this.scannerZoomStage > 1 ? "rgba(37, 99, 235, 0.9)" : "rgba(15, 23, 42, 0.75)";
        }
      } else {
        // Fallback de ampliación digital CSS
        const scaleVal = this.scannerZoomStage === 1 ? 1 : (this.scannerZoomStage === 2 ? 1.5 : 2.0);
        videoElem.style.transform = `scale(${scaleVal})`;
        videoElem.style.transition = "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)";
        if (btnZoom) {
          btnZoom.textContent = `${this.scannerZoomStage}x`;
          btnZoom.style.background = this.scannerZoomStage > 1 ? "rgba(37, 99, 235, 0.9)" : "rgba(15, 23, 42, 0.75)";
        }
      }
    } catch (e) {
      console.warn("Error alternando zoom:", e);
    }
  },

  async refocusCamera(e = null) {
    try {
      // Si el usuario toca la pantalla, mostrar indicador visual de enfoque en las coordenadas exactas del toque
      if (e && e.clientX && e.clientY) {
        const wrapper = document.querySelector(".scanner-viewport-wrapper");
        if (wrapper) {
          const rect = wrapper.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          const clickY = e.clientY - rect.top;

          const ring = document.createElement("div");
          ring.className = "scanner-tap-focus-ring";
          ring.style.left = `${clickX}px`;
          ring.style.top = `${clickY}px`;
          wrapper.appendChild(ring);
          setTimeout(() => {
            if (ring.parentNode) ring.parentNode.removeChild(ring);
          }, 650);
        }
      }

      const videoElem = document.querySelector("#barcode-scanner-view video");
      if (!videoElem || !videoElem.srcObject) return;

      const tracks = videoElem.srcObject.getVideoTracks();
      if (!tracks || tracks.length === 0) return;

      const track = tracks[0];
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};

      // Mostrar breve pulso visual en la retícula indicando intento de enfoque
      const reticle = document.querySelector(".scanner-reticle");
      if (reticle) {
        reticle.classList.add("focus-pulse");
        setTimeout(() => reticle.classList.remove("focus-pulse"), 400);
      }

      if (capabilities.focusMode && capabilities.focusMode.includes("continuous")) {
        await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
      }
    } catch (e) {
      console.warn("Re-enfoque al tocar:", e);
    }
  },

  checkScannerTorchSupport() {
    const btnTorch = document.getElementById("btn-scanner-torch");
    if (!btnTorch || !this.html5QrCodeScanner) return;
    btnTorch.style.display = "none";

    try {
      const videoElem = document.querySelector("#barcode-scanner-view video");
      if (videoElem && videoElem.srcObject) {
        const tracks = videoElem.srcObject.getVideoTracks();
        if (tracks && tracks.length > 0) {
          const track = tracks[0];
          const caps = track.getCapabilities ? track.getCapabilities() : {};
          if (caps.torch) {
            btnTorch.style.display = "flex";
          }
        }
      }
    } catch (e) {
      console.warn("No se pudo consultar capacidades de linterna:", e);
    }
  },

  async toggleScannerTorch() {
    try {
      const videoElem = document.querySelector("#barcode-scanner-view video");
      if (videoElem && videoElem.srcObject) {
        const tracks = videoElem.srcObject.getVideoTracks();
        if (tracks && tracks.length > 0) {
          const track = tracks[0];
          this.scannerTorchActive = !this.scannerTorchActive;
          await track.applyConstraints({
            advanced: [{ torch: this.scannerTorchActive }]
          });
          const btnTorch = document.getElementById("btn-scanner-torch");
          if (btnTorch) {
            btnTorch.style.background = this.scannerTorchActive ? "rgba(245, 158, 11, 0.9)" : "rgba(15, 23, 42, 0.75)";
          }
        }
      }
    } catch (e) {
      console.warn("Error alternando linterna:", e);
    }
  },

  async switchScannerCamera() {
    if (!this.scannerCameras || this.scannerCameras.length < 2) return;
    this.scannerCurrentCameraIndex = (this.scannerCurrentCameraIndex + 1) % this.scannerCameras.length;
    const nextCam = this.scannerCameras[this.scannerCurrentCameraIndex];
    if (nextCam) {
      await this.startBarcodeCamera(nextCam.id);
    }
  },

  async scanBarcodeFromFile(file) {
    if (!file || !this.html5QrCodeScanner) return;
    try {
      this.showToast("Analizando código en la imagen...", "info");
      const decodedText = await this.html5QrCodeScanner.scanFile(file, true);
      if (decodedText) {
        this.onBarcodeScanSuccess(decodedText);
      }
    } catch (err) {
      console.warn("Error escaneando archivo de imagen:", err);
      this.showToast("No se detectó ningún código de barras legible en la foto.", "warning");
    }
  },

  onBarcodeScanSuccess(decodedText, decodedResult) {
    if (!decodedText) return;
    const cleanCode = String(decodedText).trim();
    if (!cleanCode) return;

    // Vibración háptica de confirmación si está soportada
    if (navigator.vibrate) {
      try { navigator.vibrate(120); } catch (e) {}
    }

    // Pausar el flujo de escaneo
    try {
      if (this.html5QrCodeScanner && this.html5QrCodeScanner.isScanning) {
        this.html5QrCodeScanner.pause(true);
      }
    } catch (e) {
      console.warn("Pausando escáner:", e);
    }

    this.processScannedBarcode(cleanCode);
  },

  processScannedBarcode(rawCode) {
    if (!rawCode) {
      this.showToast("Por favor ingresa o escanea un código válido", "warning");
      return;
    }
    const code = String(rawCode).trim();
    const mode = this.scannerActiveMode;

    // Modo 1: Asignar al formulario de crear/editar insumo
    if (mode === "form-insumo") {
      const barcodeInput = document.getElementById("insumo-barcode");
      if (barcodeInput) {
        barcodeInput.value = code;
      }
      this.closeBarcodeScanner();
      this.showToast(`Código ${code} asignado al insumo`, "success");
      return;
    }

    // Modo 2: Selección directa en catálogo de entrega de accesorios
    if (mode === "entrega-accesorio") {
      const found = this.inventarioData.find(item => 
        (item.barcode && String(item.barcode).trim().toLowerCase() === code.toLowerCase()) ||
        (item.id_caja && String(item.id_caja).trim().toLowerCase() === code.toLowerCase())
      );

      if (found) {
        this.selectAccesorioEntrega(found);
        this.closeBarcodeScanner();
        this.showToast(`Accesorio "${found.nombre_caja}" seleccionado para entrega`, "success");
      } else {
        const searchInput = document.getElementById("buscar-accesorio-input");
        if (searchInput) {
          searchInput.value = code;
          this.filterBuscarAccesorioModal();
        }
        this.closeBarcodeScanner();
        this.showToast(`Código "${code}" no encontrado directamente. Se aplicó en el filtro.`, "info");
      }
      return;
    }

    // Modo 3: Ingreso de stock rápido
    if (mode === "ingreso-stock") {
      const found = this.inventarioData.find(item => 
        (item.barcode && String(item.barcode).trim().toLowerCase() === code.toLowerCase()) ||
        (item.id_caja && String(item.id_caja).trim().toLowerCase() === code.toLowerCase())
      );

      if (found) {
        const select = document.getElementById("ingreso-select-caja");
        if (select) {
          select.value = found.id_caja;
        }
        const cantInput = document.getElementById("ingreso-cantidad");
        if (cantInput) {
          cantInput.focus();
        }
        this.closeBarcodeScanner();
        this.showToast(`Insumo "${found.nombre_caja}" seleccionado para ingreso de stock`, "success");
        return;
      }
    }

    // Modo 4: Búsqueda general en Bodega (Detecta si existe o si es nuevo para dar opciones inmediatas)
    const found = this.inventarioData.find(item => 
      (item.barcode && String(item.barcode).trim().toLowerCase() === code.toLowerCase()) ||
      (item.id_caja && String(item.id_caja).trim().toLowerCase() === code.toLowerCase())
    );

    const guide = document.getElementById("scanner-overlay-guide");
    if (guide) guide.style.display = "none";

    const resBox = document.getElementById("scanner-result-container");
    if (!resBox) return;
    resBox.style.display = "block";

    if (found) {
      // Insumo ya registrado en bodega
      const shelfInfo = this.estanteMap[found.estanteria_id] || { numero: "?", nombre: `Estante #${found.estanteria_id}` };
      let repisaNum = 1;
      if (found.seccion_id && found.seccion_id.includes("_sec_")) {
        repisaNum = parseInt(found.seccion_id.split("_sec_")[1], 10) || 1;
      }
      const safeId = String(found.id_caja).replace(/'/g, "\\'");
      const isOk = found.estado === "OK";

      resBox.innerHTML = `
        <div class="scanner-success-card">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.75rem;">
            <div>
              <span class="badge ${isOk ? 'badge-success' : ''}" style="${!isOk ? 'background: var(--warning-subtle); color: var(--warning);' : ''} font-size: 0.72rem; margin-bottom: 0.35rem; display: inline-block;">
                ${isOk ? '✓ Insumo Registrado' : '⚠️ Stock Bajo'}
              </span>
              <h4 style="margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--text-primary); line-height: 1.3;">
                ${found.nombre_caja}
              </h4>
              <div style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 0.3rem;">
                📍 <strong>${shelfInfo.nombre}</strong> · Repisa ${repisaNum} · Código: <code style="font-family: var(--font-mono); color: var(--primary);">${code}</code>
              </div>
            </div>
            <div style="text-align: right; background: var(--bg-subtle); padding: 0.4rem 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--border-subtle); min-width: 75px;">
              <div style="font-size: 1.3rem; font-weight: 800; color: var(--primary); line-height: 1;">${found.cantidad}</div>
              <div style="font-size: 0.68rem; color: var(--text-tertiary); margin-top: 2px;">en stock</div>
            </div>
          </div>

          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="app.handleScannedAction('view', '${safeId}')" style="flex: 1; font-weight: 600;">
              🔍 Ver Ficha / Salida
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="app.handleScannedAction('stock', '${safeId}')" style="flex: 1;">
              ➕ Sumar Stock
            </button>
            <button type="button" class="btn btn-subtle btn-sm" onclick="app.handleScannedAction('filter', '${code}')" title="Filtrar en la bodega">
              Filtro Bodega
            </button>
            <button type="button" class="btn btn-subtle btn-sm" onclick="app.resumeBarcodeScanner()" title="Escanear otro código">
              🔄 Otro
            </button>
          </div>
        </div>
      `;
    } else {
      // Insumo NO registrado -> opción directa de darlo de alta
      const safeCode = code.replace(/'/g, "\\'");
      resBox.innerHTML = `
        <div class="scanner-new-card">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem;">
            <span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #d97706; font-size: 0.72rem; font-weight: 700;">
              Código No Registrado en Bodega
            </span>
          </div>
          <h4 style="margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--text-primary);">
            Código detectado: <code style="font-family: var(--font-mono); font-size: 1.05rem; color: var(--primary);">${code}</code>
          </h4>
          <p style="font-size: 0.78rem; color: var(--text-secondary); margin: 0.35rem 0 0.85rem 0; line-height: 1.4;">
            Este código de barras no coincide con ningún producto existente. Puedes crear e ingresar este nuevo insumo al inventario ahora mismo.
          </p>

          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="app.handleScannedNewAction('create', '${safeCode}')" style="flex: 1.4; font-weight: 600;">
              ➕ Crear Nuevo Insumo con este Código
            </button>
            <button type="button" class="btn btn-subtle btn-sm" onclick="app.resumeBarcodeScanner()">
              🔄 Reintentar
            </button>
          </div>
        </div>
      `;
    }
  },

  handleScannedAction(action, param) {
    this.closeBarcodeScanner();
    if (action === "view") {
      const box = this.inventarioData.find(b => b.id_caja === param);
      if (box) this.openBoxModal(box);
    } else if (action === "stock") {
      this.openIngresoStockModal(param);
    } else if (action === "filter") {
      const input = document.getElementById("inventario-search");
      if (input) {
        input.value = param;
        this.filterInventario();
      }
    }
  },

  handleScannedNewAction(action, code) {
    this.closeBarcodeScanner();
    if (action === "create") {
      // Abre el modal para crear nuevo insumo con el código de barra ya asignado
      this.openNewInsumoModal(null, null, code);
      this.showToast(`Completa los datos para registrar el nuevo insumo con código ${code}`, "info");
    }
  },

  resumeBarcodeScanner() {
    const resBox = document.getElementById("scanner-result-container");
    if (resBox) {
      resBox.style.display = "none";
      resBox.innerHTML = "";
    }
    const guide = document.getElementById("scanner-overlay-guide");
    if (guide) guide.style.display = "flex";

    const manualInput = document.getElementById("scanner-manual-input");
    if (manualInput) manualInput.value = "";

    try {
      if (this.html5QrCodeScanner) {
        this.html5QrCodeScanner.resume();
      } else {
        this.startBarcodeCamera();
      }
    } catch (e) {
      console.warn("Reanudando escáner:", e);
      this.startBarcodeCamera();
    }
  },

  closeBarcodeScanner() {
    this.scannerZoomStage = 1;
    const btnZoom = document.getElementById("btn-scanner-zoom");
    if (btnZoom) {
      btnZoom.textContent = "1x";
      btnZoom.style.background = "rgba(15, 23, 42, 0.75)";
    }
    const modal = document.getElementById("modal-barcode-scanner");
    if (modal) modal.classList.remove("active");

    if (this.html5QrCodeScanner) {
      const scanner = this.html5QrCodeScanner;
      this.html5QrCodeScanner = null;
      try {
        if (scanner.isScanning) {
          scanner.stop().then(() => {
            scanner.clear();
          }).catch(err => {
            console.warn("Error deteniendo escáner:", err);
            scanner.clear();
          });
        } else {
          scanner.clear();
        }
      } catch (e) {
        console.warn("Error al cerrar escáner:", e);
      }
    }
  },

  /* ==========================================================================
     MÓDULO ENTREGA DE ACCESORIOS E INSUMOS CLÍNICOS
     ========================================================================== */
  switchEntregasSubTab(subTab) {
    const vNueva = document.getElementById("entregas-subview-nueva");
    const vHist = document.getElementById("entregas-subview-historial");
    const btnNueva = document.getElementById("btn-tab-nueva-entrega");
    const btnHist = document.getElementById("btn-tab-historial-entregas");

    if (subTab === "nueva") {
      if (vNueva) vNueva.style.display = "block";
      if (vHist) vHist.style.display = "none";
      if (btnNueva) {
        btnNueva.className = "btn btn-primary btn-sm";
      }
      if (btnHist) {
        btnHist.className = "btn btn-outline btn-sm";
      }
      if (this.entregaSignaturePad) {
        setTimeout(() => this.entregaSignaturePad.initCanvas(), 100);
      }
    } else {
      if (vNueva) vNueva.style.display = "none";
      if (vHist) vHist.style.display = "block";
      if (btnNueva) {
        btnNueva.className = "btn btn-outline btn-sm";
      }
      if (btnHist) {
        btnHist.className = "btn btn-primary btn-sm";
      }
      this.loadEntregasHistory();
    }
  },

  async loadEntregasView() {
    // Configurar fechas por defecto si están vacías
    const fDesde = document.getElementById("filtro-entrega-desde");
    const fHasta = document.getElementById("filtro-entrega-hasta");
    const now = new Date();
    const hoyStr = now.toISOString().slice(0, 10);
    const primerDiaMes = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);

    if (fDesde && !fDesde.value) fDesde.value = primerDiaMes;
    if (fHasta && !fHasta.value) fHasta.value = hoyStr;

    // Cargar listas desplegables
    await this.populateEntregasServicios();
    await this.populateEntregasAccesorios();

    // Inicializar canvas de firma
    if (this.entregaSignaturePad) {
      setTimeout(() => this.entregaSignaturePad.initCanvas(), 120);
    }
  },

  async populateEntregasServicios() {
    const select = document.getElementById("entrega-servicio");
    if (!select) return;

    let servicios = [];
    try {
      const res = await fetch("/api/unidades");
      if (res.ok) {
        servicios = await res.json();
      }
    } catch (e) {
      console.warn("No se pudo obtener lista de servicios desde API:", e);
    }

    if (!servicios || servicios.length === 0) {
      servicios = [...this.serviciosClinicosOficiales];
    } else {
      const setServicios = new Set([...servicios, ...this.serviciosClinicosOficiales]);
      servicios = Array.from(setServicios).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
    }

    select.innerHTML = '<option value="">-- Selecciona el Servicio Clínico --</option>';
    servicios.sort().forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s;
      select.appendChild(opt);
    });
  },

  async populateEntregasAccesorios() {
    try {
      const res = await fetch("/api/inventario");
      if (!res.ok) throw new Error("Error cargando inventario");
      const items = await res.json();
      this.entregasInsumosList = Array.isArray(items) ? items : [];

      const select = document.getElementById("entrega-accesorio-select");
      if (select) {
        select.innerHTML = '<option value="">-- Selecciona un accesorio de bodega --</option>';
        const sorted = [...this.entregasInsumosList].sort((a, b) =>
          (a.nombre_caja || "").localeCompare(b.nombre_caja || "")
        );
        sorted.forEach(item => {
          const opt = document.createElement("option");
          opt.value = item.id_caja;
          const stock = item.cantidad || 0;
          const estadoTxt = stock === 0 ? "⚠️ SIN STOCK" : `${stock} un. disp.`;
          opt.textContent = `${item.nombre_caja || item.id_caja} (${estadoTxt} - Estante: ${item.estanteria_id || 'S/E'})`;
          select.appendChild(opt);
        });
      }
    } catch (err) {
      console.error("Error al cargar accesorios para entrega:", err);
    }
  },

  /* ==========================================================================
     VENTANA DE BÚSQUEDA Y SELECCIÓN DE ACCESORIO EN BODEGA
     ========================================================================== */
  async openBuscarAccesorioModal() {
    const modal = document.getElementById("modal-buscar-accesorio");
    if (!modal) return;

    modal.classList.add("active");

    // Si aún no se han cargado los insumos, cargarlos ahora
    if (!this.entregasInsumosList || this.entregasInsumosList.length === 0) {
      await this.populateEntregasAccesorios();
    }

    const input = document.getElementById("buscar-accesorio-input");
    if (input) {
      input.value = "";
      setTimeout(() => input.focus(), 150);
    }

    // Resetear filtro a 'all'
    this.buscarAccesorioFilter = "all";
    const tabs = document.querySelectorAll("#buscar-accesorio-filter-tabs .filter-stock-tab");
    tabs.forEach(t => {
      if (t.getAttribute("data-filter") === "all") {
        t.className = "btn btn-sm btn-primary filter-stock-tab";
      } else {
        t.className = "btn btn-sm btn-outline filter-stock-tab";
      }
    });

    this.renderBuscarAccesorioList();
  },

  closeBuscarAccesorioModal() {
    const modal = document.getElementById("modal-buscar-accesorio");
    if (modal) modal.classList.remove("active");
  },

  setBuscarAccesorioFilter(filter, btn) {
    this.buscarAccesorioFilter = filter;
    const tabs = document.querySelectorAll("#buscar-accesorio-filter-tabs .filter-stock-tab");
    tabs.forEach(t => {
      t.className = "btn btn-sm btn-outline filter-stock-tab";
    });
    if (btn) {
      btn.className = "btn btn-sm btn-primary filter-stock-tab";
    }
    this.renderBuscarAccesorioList();
  },

  filterBuscarAccesorioModal() {
    this.renderBuscarAccesorioList();
  },

  renderBuscarAccesorioList() {
    const listCont = document.getElementById("buscar-accesorio-lista");
    const input = document.getElementById("buscar-accesorio-input");
    const countAll = document.getElementById("count-stock-all");
    const countAvail = document.getElementById("count-stock-avail");
    const countCrit = document.getElementById("count-stock-crit");
    const countEmpty = document.getElementById("count-stock-empty");
    const resumenEl = document.getElementById("buscar-accesorio-resumen");

    if (!listCont) return;

    const allItems = this.entregasInsumosList || [];
    const q = input ? input.value.toLowerCase().trim() : "";

    // Contadores globales
    let cAll = allItems.length;
    let cAvail = 0;
    let cCrit = 0;
    let cEmpty = 0;

    allItems.forEach(i => {
      const cant = i.cantidad || 0;
      if (cant > 4) cAvail++;
      else if (cant >= 1 && cant <= 4) cCrit++;
      else cEmpty++;
    });

    if (countAll) countAll.textContent = cAll;
    if (countAvail) countAvail.textContent = cAvail;
    if (countCrit) countCrit.textContent = cCrit;
    if (countEmpty) countEmpty.textContent = cEmpty;

    // Filtrar por texto
    let filtered = allItems.filter(i => {
      if (!q) return true;
      const nom = (i.nombre_caja || "").toLowerCase();
      const id = (i.id_caja || "").toLowerCase();
      const est = (i.estanteria_id || "").toLowerCase();
      const sec = (i.seccion_id || "").toLowerCase();
      const bar = (i.barcode || "").toLowerCase();
      return nom.includes(q) || id.includes(q) || est.includes(q) || sec.includes(q) || bar.includes(q);
    });

    // Filtrar por pestaña de stock
    if (this.buscarAccesorioFilter === "available") {
      filtered = filtered.filter(i => (i.cantidad || 0) > 4);
    } else if (this.buscarAccesorioFilter === "critical") {
      filtered = filtered.filter(i => (i.cantidad || 0) >= 1 && (i.cantidad || 0) <= 4);
    } else if (this.buscarAccesorioFilter === "empty") {
      filtered = filtered.filter(i => (i.cantidad || 0) <= 0);
    }

    // Ordenar alfabéticamente por nombre
    filtered.sort((a, b) => (a.nombre_caja || "").localeCompare(b.nombre_caja || ""));

    if (resumenEl) {
      resumenEl.textContent = `Mostrando ${filtered.length} accesorio(s) (${cAvail + cCrit} disponibles para entrega).`;
    }

    if (filtered.length === 0) {
      listCont.innerHTML = `
        <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-tertiary);">
          <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🔍</div>
          <div style="font-weight: 600; font-size: 0.95rem; color: var(--text-primary);">No se encontraron accesorios</div>
          <div style="font-size: 0.8rem; margin-top: 0.25rem;">Intenta con otro término de búsqueda o cambia el filtro de stock.</div>
        </div>
      `;
      return;
    }

    let html = "";
    filtered.forEach(item => {
      const stock = item.cantidad || 0;
      const isSelected = this.selectedEntregaAccesorio && this.selectedEntregaAccesorio.id_caja === item.id_caja;
      
      let badgeBg, badgeColor, stockLabel, btnClass, btnText, itemDisabled;
      if (stock > 4) {
        badgeBg = "rgba(16, 185, 129, 0.15)";
        badgeColor = "#10b981";
        stockLabel = "Stock Disponible";
        btnClass = "btn btn-primary btn-sm";
        btnText = isSelected ? "✓ Seleccionado" : "Seleccionar ➔";
        itemDisabled = false;
      } else if (stock >= 1) {
        badgeBg = "rgba(245, 158, 11, 0.15)";
        badgeColor = "#f59e0b";
        stockLabel = "⚠️ Stock Crítico";
        btnClass = "btn btn-primary btn-sm";
        btnText = isSelected ? "✓ Seleccionado" : "Seleccionar ➔";
        itemDisabled = false;
      } else {
        badgeBg = "rgba(239, 68, 68, 0.15)";
        badgeColor = "#ef4444";
        stockLabel = "Agotado";
        btnClass = "btn btn-disabled btn-sm";
        btnText = "Sin Stock";
        itemDisabled = true;
      }

      const selectedBorder = isSelected ? "border-color: var(--color-primary, #2563eb); background: rgba(37, 99, 235, 0.06);" : "";

      html += `
        <div class="accesorio-search-item ${itemDisabled ? 'disabled' : ''}" 
             onclick="${itemDisabled ? `app.showToast('Este insumo no tiene stock disponible', 'warning')` : `app.selectEntregaAccesorio('${item.id_caja}')`}"
             style="${selectedBorder}">
          <div style="flex: 1; padding-right: 0.85rem; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem; flex-wrap: wrap;">
              <span style="font-weight: 700; font-size: 0.92rem; color: var(--text-primary);">${item.nombre_caja || 'Sin Nombre'}</span>
              <span class="badge" style="font-size: 0.7rem; background: var(--bg-surface-elevated, #f1f5f9); color: var(--text-secondary); border: 1px solid var(--border-subtle, #e2e8f0); padding: 0.15rem 0.45rem;">
                ${item.id_caja}
              </span>
            </div>
            <div style="font-size: 0.76rem; color: var(--text-secondary); display: flex; gap: 0.85rem; flex-wrap: wrap;">
              <span>📍 Estante: <strong style="color: var(--text-primary);">${item.estanteria_id || 'S/E'}</strong></span>
              <span>📦 Sección: <strong style="color: var(--text-primary);">${item.seccion_id || 'S/S'}</strong></span>
              ${item.barcode ? `<span style="color: var(--text-tertiary);">🏷️ ${item.barcode}</span>` : ''}
            </div>
          </div>
          
          <div class="accesorio-search-item-actions" style="display: flex; align-items: center; gap: 0.65rem; flex-shrink: 0;">
            <div style="text-align: right;">
              <div style="font-size: 1rem; font-weight: 800; color: ${badgeColor}; line-height: 1.1;">
                ${stock} un.
              </div>
              <div style="font-size: 0.65rem; font-weight: 600; color: ${badgeColor}; margin-top: 1px;">
                ${stockLabel}
              </div>
            </div>
            <button type="button" class="${btnClass}" style="white-space: nowrap; font-size: 0.75rem; padding: 0.3rem 0.65rem; pointer-events: none;">
              ${btnText}
            </button>
          </div>
        </div>
      `;
    });

    listCont.innerHTML = html;
  },

  selectEntregaAccesorio(itemOrId) {
    if (!itemOrId) return;
    let item = null;
    if (typeof itemOrId === "object" && itemOrId !== null) {
      item = itemOrId;
    } else {
      item = (this.entregasInsumosList || []).find(i => i.id_caja === itemOrId);
    }
    if (!item) return;

    const stock = parseInt(item.cantidad, 10) || 0;
    if (stock <= 0) {
      this.showToast(`El accesorio "${item.nombre_caja || item.id_caja}" no tiene stock disponible en bodega`, "warning");
      return;
    }

    this.entregaCurrentPickerItem = item;

    // Cambiar caja disparadora por tarjeta del insumo en el picker
    const triggerBox = document.getElementById("entrega-accesorio-trigger");
    const pickerCard = document.getElementById("entrega-accesorio-selected-card");
    const nombreEl = document.getElementById("entrega-selected-nombre");
    const idEl = document.getElementById("entrega-selected-id");
    const estanteEl = document.getElementById("entrega-selected-estante");
    const seccionEl = document.getElementById("entrega-selected-seccion");
    const stockBadge = document.getElementById("entrega-selected-stock-badge");
    const cantInput = document.getElementById("entrega-cantidad");

    if (triggerBox) triggerBox.style.display = "none";
    if (pickerCard) pickerCard.style.display = "block";

    if (nombreEl) nombreEl.textContent = item.nombre_caja || item.id_caja;
    if (idEl) idEl.textContent = item.id_caja;
    if (estanteEl) estanteEl.textContent = item.estanteria_id || "S/E";
    if (seccionEl) seccionEl.textContent = item.seccion_id || "S/S";

    const isCritical = stock < 5;
    const badgeColor = isCritical ? '#f59e0b' : '#10b981';

    if (stockBadge) {
      stockBadge.style.color = badgeColor;
      stockBadge.innerHTML = `🟢 <strong>${stock}</strong> un. disp.`;
    }

    if (cantInput) {
      cantInput.setAttribute("max", stock);
      cantInput.value = 1;
      setTimeout(() => cantInput.focus(), 100);
    }

    this.closeBuscarAccesorioModal();
    this.showToast(`Insumo "${item.nombre_caja}" seleccionado. Indica cantidad y pulsa "Agregar a la Entrega".`, "info");
  },

  selectAccesorioEntrega(itemOrId) {
    this.selectEntregaAccesorio(itemOrId);
  },

  clearCurrentPickerItem() {
    this.entregaCurrentPickerItem = null;
    const triggerBox = document.getElementById("entrega-accesorio-trigger");
    const pickerCard = document.getElementById("entrega-accesorio-selected-card");
    const cantInput = document.getElementById("entrega-cantidad");

    if (triggerBox) triggerBox.style.display = "flex";
    if (pickerCard) pickerCard.style.display = "none";
    if (cantInput) {
      cantInput.removeAttribute("max");
      cantInput.value = 1;
    }
  },

  clearSelectedEntregaAccesorio() {
    this.clearCurrentPickerItem();
  },

  addItemToEntregaList() {
    if (!this.entregaCurrentPickerItem) {
      this.showToast("Primero selecciona un accesorio de la bodega", "warning");
      this.openBuscarAccesorioModal();
      return;
    }

    const item = this.entregaCurrentPickerItem;
    const cantInput = document.getElementById("entrega-cantidad");
    const qtyToAdd = parseInt(cantInput ? cantInput.value : 1, 10);
    const stockMax = parseInt(item.cantidad, 10) || 0;

    if (isNaN(qtyToAdd) || qtyToAdd <= 0) {
      this.showToast("La cantidad debe ser mayor a 0", "warning");
      if (cantInput) cantInput.focus();
      return;
    }

    if (!this.entregaItemsList) this.entregaItemsList = [];

    const existingIdx = this.entregaItemsList.findIndex(i => i.id_caja === item.id_caja);
    if (existingIdx !== -1) {
      const existingItem = this.entregaItemsList[existingIdx];
      const totalRequested = existingItem.cantidad + qtyToAdd;
      if (totalRequested > stockMax) {
        this.showToast(`No puedes superar el stock disponible de ${stockMax} un. (ya agregaste ${existingItem.cantidad} un.)`, "error");
        if (cantInput) cantInput.focus();
        return;
      }
      existingItem.cantidad = totalRequested;
      this.showToast(`Se agregaron ${qtyToAdd} un. más de "${item.nombre_caja}" (total: ${existingItem.cantidad} un.)`, "success");
    } else {
      if (qtyToAdd > stockMax) {
        this.showToast(`No puedes superar el stock disponible (${stockMax} un.)`, "error");
        if (cantInput) cantInput.focus();
        return;
      }
      this.entregaItemsList.push({
        id_caja: item.id_caja,
        nombre_caja: item.nombre_caja || item.id_caja,
        estanteria_id: item.estanteria_id || "S/E",
        seccion_id: item.seccion_id || "S/S",
        stock_disponible: stockMax,
        cantidad: qtyToAdd
      });
      this.showToast(`"${item.nombre_caja}" (${qtyToAdd} un.) agregado a la entrega`, "success");
    }

    this.clearCurrentPickerItem();
    this.renderEntregaItemsList();
  },

  updateEntregaItemQty(idx, delta) {
    if (!this.entregaItemsList || !this.entregaItemsList[idx]) return;
    const it = this.entregaItemsList[idx];
    const newQty = it.cantidad + delta;
    if (newQty <= 0) {
      this.removeEntregaItem(idx);
      return;
    }
    if (newQty > it.stock_disponible) {
      this.showToast(`Stock máximo disponible para este insumo: ${it.stock_disponible} un.`, "warning");
      return;
    }
    it.cantidad = newQty;
    this.renderEntregaItemsList();
  },

  removeEntregaItem(idx) {
    if (!this.entregaItemsList || !this.entregaItemsList[idx]) return;
    const removed = this.entregaItemsList.splice(idx, 1)[0];
    this.renderEntregaItemsList();
    this.showToast(`Insumo "${removed.nombre_caja}" removido de la entrega`, "info");
  },

  renderEntregaItemsList() {
    const listEl = document.getElementById("entrega-items-list");
    const countEl = document.getElementById("entrega-items-count");
    const totalUnitsEl = document.getElementById("entrega-items-total-units");

    const items = this.entregaItemsList || [];
    const totalUnits = items.reduce((acc, it) => acc + (parseInt(it.cantidad, 10) || 0), 0);

    if (countEl) countEl.textContent = items.length;
    if (totalUnitsEl) totalUnitsEl.textContent = `Total: ${totalUnits} unidad${totalUnits === 1 ? '' : 'es'}`;

    if (!listEl) return;

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="entrega-basket-empty">
          📦 Aún no has agregado insumos a esta entrega.<br>
          <span style="font-size: 0.75rem; color: var(--text-tertiary);">Selecciona uno o más accesorios arriba y pulsa "Agregar a la Entrega".</span>
        </div>
      `;
      return;
    }

    let html = "";
    items.forEach((it, idx) => {
      const isMax = it.cantidad >= it.stock_disponible;
      html += `
        <div class="entrega-basket-item">
          <div class="entrega-basket-info">
            <div style="width: 28px; height: 28px; border-radius: 6px; background: rgba(37,99,235,0.1); color: var(--color-primary, #2563eb); display: flex; align-items: center; justify-content: center; font-size: 0.9rem; flex-shrink: 0;">
              📦
            </div>
            <div style="min-width: 0; flex: 1;">
              <div style="font-weight: 700; font-size: 0.85rem; color: var(--text-primary); word-break: break-word;">
                ${this.escapeHtml(it.nombre_caja)}
              </div>
              <div style="font-size: 0.72rem; color: var(--text-secondary); margin-top: 1px;">
                <span class="badge" style="font-size: 0.65rem; padding: 0.1rem 0.35rem; background: var(--bg-surface-elevated, #f1f5f9); color: var(--text-secondary); border: 1px solid var(--border-subtle, #e2e8f0); margin-right: 4px;">
                  ${this.escapeHtml(it.id_caja)}
                </span>
                Est: <strong>${this.escapeHtml(it.estanteria_id)}</strong> · Sec: <strong>${this.escapeHtml(it.seccion_id)}</strong> · Disp: <strong style="color: #10b981;">${it.stock_disponible} un.</strong>
              </div>
            </div>
          </div>

          <div class="entrega-basket-actions" style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;">
            <div class="entrega-basket-stepper">
              <button type="button" class="entrega-stepper-btn" onclick="app.updateEntregaItemQty(${idx}, -1)" title="Disminuir cantidad">
                −
              </button>
              <span class="entrega-basket-qty">
                ${it.cantidad}
              </span>
              <button type="button" class="entrega-stepper-btn" onclick="app.updateEntregaItemQty(${idx}, 1)" ${isMax ? 'disabled' : ''} title="${isMax ? 'Stock máximo alcanzado' : 'Aumentar cantidad'}">
                +
              </button>
            </div>
            <button type="button" class="entrega-basket-remove" onclick="app.removeEntregaItem(${idx})" title="Quitar de la entrega">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </div>
      `;
    });

    listEl.innerHTML = html;
  },

  clearEntregaSignature() {
    if (this.entregaSignaturePad) {
      this.entregaSignaturePad.clear();
      this.showToast("Lienzo de firma limpiado", "info");
    }
  },

  resetEntregaForm() {
    const receptorInput = document.getElementById("entrega-receptor");
    const servicioSelect = document.getElementById("entrega-servicio");
    const obsInput = document.getElementById("entrega-observaciones");

    if (receptorInput) receptorInput.value = "";
    if (servicioSelect) servicioSelect.value = "";
    if (obsInput) obsInput.value = "";

    this.entregaItemsList = [];
    this.clearCurrentPickerItem();
    this.renderEntregaItemsList();

    if (this.entregaSignaturePad) {
      this.entregaSignaturePad.clear();
    }
  },

  async submitEntregaAccesorio() {
    const receptorInput = document.getElementById("entrega-receptor");
    const servicioSelect = document.getElementById("entrega-servicio");
    const obsInput = document.getElementById("entrega-observaciones");
    const submitBtn = document.getElementById("btn-submit-entrega");

    if (!receptorInput || !servicioSelect) return;

    const receptor = receptorInput.value.trim();
    const servicio = servicioSelect.value.trim();
    const obs = obsInput ? obsInput.value.trim() : "";

    if (!receptor) {
      this.showToast("Ingresa el nombre de quien recibe los insumos", "warning");
      receptorInput.focus();
      return;
    }

    if (!servicio) {
      this.showToast("Selecciona el servicio clínico de destino", "warning");
      servicioSelect.focus();
      return;
    }

    // Si el usuario tiene un insumo seleccionado en el picker pero no presionó "Agregar", agregarlo automáticamente
    if (this.entregaCurrentPickerItem) {
      this.addItemToEntregaList();
    }

    if (!this.entregaItemsList || this.entregaItemsList.length === 0) {
      this.showToast("Debes agregar al menos un insumo a la entrega antes de confirmar", "warning");
      this.openBuscarAccesorioModal();
      return;
    }

    if (!this.entregaSignaturePad || this.entregaSignaturePad.isEmpty()) {
      this.showToast("Debe registrar la firma digital de recepción conforme antes de continuar", "warning");
      return;
    }

    const firmaData = this.entregaSignaturePad.toDataURL();
    const usuarioEntrega = (this.currentUser && (this.currentUser.nombre || this.currentUser.username)) || "Técnico EEMM";

    const payloadItems = this.entregaItemsList.map(it => ({
      id_caja: it.id_caja,
      nombre_accesorio: it.nombre_caja,
      cantidad: it.cantidad
    }));

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm" style="width:14px;height:14px;border-width:2px;"></span> Descontando stock de bodega y registrando...`;
    }

    try {
      const res = await fetch("/api/entregas-accesorios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre_receptor: receptor,
          servicio: servicio,
          items: payloadItems,
          firma_data: firmaData,
          observaciones: obs,
          usuario_entrega: usuarioEntrega
        })
      });

      let data = null;
      try {
        data = await res.json();
      } catch (e) {}

      if (!res.ok) {
        throw new Error((data && data.detail) || `Error ${res.status} al registrar la entrega`);
      }

      this.showToast(data.message || "Entrega registrada exitosamente", "success");

      // Descargar automáticamente el acta PDF individual de entrega de accesorios
      if (data.entrega && data.entrega.id) {
        const folioClean = (data.entrega.folio || `ACC_${data.entrega.id}`).replace('/', '_');
        this.downloadEntregaAccesorioPdf(data.entrega.id, folioClean);
      }

      // Actualizar datos locales de bodega si están cacheados
      if (data.cajas && Array.isArray(data.cajas) && this.inventarioData && Array.isArray(this.inventarioData)) {
        data.cajas.forEach(upd => {
          const idx = this.inventarioData.findIndex(i => i.id_caja === upd.id_caja);
          if (idx !== -1) {
            this.inventarioData[idx] = { ...this.inventarioData[idx], ...upd };
          }
        });
      }
      this.estantesSummary = [];

      // Resetear formulario
      this.resetEntregaForm();

      // Recargar lista de accesorios para reflejar el nuevo stock
      await this.populateEntregasAccesorios();

      // Cambiar a la pestaña de historial para ver la nueva entrega
      this.switchEntregasSubTab("historial");

    } catch (err) {
      console.error("Error registrando entrega:", err);
      this.showToast(err.message || "Error al registrar la entrega", "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
          Confirmar Entrega y Descontar Stock
        `;
      }
    }
  },

  async loadEntregasHistory() {
    const fDesde = document.getElementById("filtro-entrega-desde");
    const fHasta = document.getElementById("filtro-entrega-hasta");
    const fQ = document.getElementById("filtro-entrega-q");
    const tbody = document.getElementById("entregas-history-tbody");
    const kpiBar = document.getElementById("entregas-kpi-bar");

    if (!tbody) return;

    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <span class="spinner-border spinner-border-sm" style="width:16px;height:16px;border-width:2px;"></span> Cargando historial de entregas...
        </td>
      </tr>
    `;

    const desde = fDesde ? fDesde.value.trim() : "";
    const hasta = fHasta ? fHasta.value.trim() : "";
    const q = fQ ? fQ.value.trim() : "";

    const params = new URLSearchParams();
    if (desde) params.append("fecha_inicio", desde);
    if (hasta) params.append("fecha_fin", hasta);
    if (q) params.append("q", q);
    params.append("limit", 150);

    try {
      const res = await fetch(`/api/entregas-accesorios?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar historial de entregas");
      const entregas = await res.json();
      this.entregasData = Array.isArray(entregas) ? entregas : [];

      // Renderizar KPIs
      const totalEntregas = this.entregasData.length;
      const totalUnidades = this.entregasData.reduce((acc, e) => acc + (parseInt(e.cantidad, 10) || 0), 0);
      const serviciosSet = new Set(this.entregasData.map(e => e.servicio).filter(Boolean));

      if (kpiBar) {
        kpiBar.innerHTML = `
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Entregas en Período</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #10b981; margin-top: 2px;">${totalEntregas}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Unidades Despachadas</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: var(--primary); margin-top: 2px;">${totalUnidades} un.</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Servicios Receptores</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: var(--warning); margin-top: 2px;">${serviciosSet.size} áreas</div>
          </div>
        `;
      }

      if (totalEntregas === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-tertiary);">
              <div style="font-size: 1.75rem; margin-bottom: 0.4rem;">📦</div>
              <div style="font-weight: 600; color: var(--text-secondary);">No se encontraron entregas registradas en este período.</div>
              <div style="font-size: 0.78rem; margin-top: 4px;">Prueba ajustando el rango de fechas o registra una nueva entrega.</div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = this.entregasData.map((e, idx) => {
        const fecha = e.fecha_fmt || e.fecha || "";
        const folio = e.folio || `ENT-${e.id}`;
        const firmaThumb = e.firma_data
          ? `<img src="${e.firma_data}" alt="Firma" style="max-height: 28px; max-width: 80px; object-fit: contain; background: white; border: 1px solid var(--border-subtle); border-radius: 3px; padding: 1px;">`
          : `<span style="font-size: 0.7rem; color: var(--text-tertiary);">(Sin firma)</span>`;

        let accHtml = "";
        let itemsArr = [];
        if (e.items && Array.isArray(e.items) && e.items.length > 0) {
          itemsArr = e.items;
        } else if (e.items_json) {
          try { itemsArr = JSON.parse(e.items_json); } catch (err) { itemsArr = []; }
        }

        if (itemsArr && itemsArr.length > 1) {
          accHtml = `
            <div style="font-weight: 700; font-size: 0.825rem; color: var(--color-primary, #2563eb); margin-bottom: 3px;">
              📦 Despacho múltiple (${itemsArr.length} insumos):
            </div>
            <ul style="margin: 0; padding-left: 1.15rem; font-size: 0.75rem; color: var(--text-primary); line-height: 1.35;">
              ${itemsArr.map(it => `<li><strong>${this.escapeHtml(it.nombre_accesorio || it.nombre_caja || it.id_caja)}</strong>: ${it.cantidad} un.</li>`).join('')}
            </ul>
          `;
        } else if (itemsArr && itemsArr.length === 1) {
          const single = itemsArr[0];
          accHtml = `<div style="font-weight: 600; font-size: 0.825rem; color: var(--text-primary);">${this.escapeHtml(single.nombre_accesorio || single.nombre_caja || e.nombre_accesorio || '')}</div>`;
        } else {
          accHtml = `<div style="font-weight: 600; font-size: 0.825rem; color: var(--text-primary);">${this.escapeHtml(e.nombre_accesorio || '')}</div>`;
        }

        if (e.observaciones) {
          accHtml += `
            <div style="font-size: 0.7rem; color: var(--text-tertiary); margin-top: 3px; font-style: italic;">
              ${this.escapeHtml(e.observaciones)}
            </div>
          `;
        }

        const cantBadge = (itemsArr && itemsArr.length > 1)
          ? `<span class="badge badge-primary" style="font-weight: 700; font-size: 0.825rem;" title="${itemsArr.length} insumos distintos">${e.cantidad} un.</span><div style="font-size: 0.65rem; color: var(--text-tertiary); margin-top: 2px;">(${itemsArr.length} ítems)</div>`
          : `<span class="badge badge-primary" style="font-weight: 700; font-size: 0.825rem;">${e.cantidad} un.</span>`;

        return `
          <tr>
            <td>
              <span class="badge" style="background: rgba(16, 185, 129, 0.12); color: #10b981; font-weight: 700; font-family: monospace;">
                ${this.escapeHtml(folio)}
              </span>
            </td>
            <td style="font-size: 0.78rem; color: var(--text-secondary); white-space: nowrap;">
              ${this.escapeHtml(fecha)}
            </td>
            <td>
              <span style="font-weight: 600; color: var(--text-primary); font-size: 0.825rem;">
                ${this.escapeHtml(e.servicio || '')}
              </span>
            </td>
            <td>
              ${accHtml}
            </td>
            <td style="text-align: center;">
              ${cantBadge}
            </td>
            <td>
              <div style="font-weight: 600; font-size: 0.825rem; color: var(--text-primary);">
                ${this.escapeHtml(e.nombre_receptor || '')}
              </div>
            </td>
            <td style="font-size: 0.78rem; color: var(--text-secondary);">
              ${this.escapeHtml(e.usuario_entrega || 'Técnico')}
            </td>
            <td style="text-align: center;">
              ${firmaThumb}
            </td>
            <td style="text-align: center; white-space: nowrap;">
              <button type="button" class="btn btn-outline btn-xs" onclick="app.downloadEntregaAccesorioPdf(${e.id}, '${this.escapeHtml(folio)}')" title="Descargar acta individual en PDF" style="display: inline-flex; align-items: center; gap: 3px; padding: 4px 8px; font-weight: 600;">
                📄 PDF
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (err) {
      console.error("Error al cargar entregas:", err);
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 2rem; color: var(--danger, #ef4444);">
            No fue posible cargar el historial de entregas: ${this.escapeHtml(err.message || 'Error del servidor')}
          </td>
        </tr>
      `;
    }
  },

  downloadEntregaAccesorioPdf(id, folio) {
    const folioClean = (folio || `ACC_${id}`).replace('/', '_');
    const filename = `Acta_Entrega_Accesorio_${folioClean}.pdf`;
    const userIdParam = (this.currentUser && this.currentUser.id) ? `&user_id=${this.currentUser.id}` : '';
    this.handlePdfDownloadOrView(`/api/entregas-accesorios/${id}/pdf?download=true${userIdParam}`, filename);
  },

  exportEntregasPdf() {
    const fDesde = document.getElementById("filtro-entrega-desde");
    const fHasta = document.getElementById("filtro-entrega-hasta");
    const fQ = document.getElementById("filtro-entrega-q");

    const desde = fDesde ? fDesde.value.trim() : "";
    const hasta = fHasta ? fHasta.value.trim() : "";
    const q = fQ ? fQ.value.trim() : "";

    const params = new URLSearchParams();
    if (desde) params.append("fecha_inicio", desde);
    if (hasta) params.append("fecha_fin", hasta);
    if (q) params.append("q", q);
    params.append("download", "true");

    const url = `/api/entregas-accesorios/pdf?${params.toString()}`;
    const fIni = desde || "inicio";
    const fFin = hasta || "actual";
    const filename = `Reporte_Entregas_Accesorios_${fIni}_${fFin}.pdf`;

    this.handlePdfDownloadOrView(url, filename);
  },

  /* ==========================================================================
     MÓDULO OFICIAL DE ENTREGA Y RETIRO DE EQUIPOS MÉDICOS
     ========================================================================== */
  entregaEquipoMode: "ENTREGA",
  selectedEntregaEquipoId: null,

  switchEntregaEquiposSubTab(subTab) {
    const vNueva = document.getElementById("entrega-equipos-subview-nueva");
    const vHist = document.getElementById("entrega-equipos-subview-historial");
    const btnNueva = document.getElementById("btn-tab-nueva-entrega-eq");
    const btnRetiro = document.getElementById("btn-tab-nuevo-retiro-eq");
    const btnHist = document.getElementById("btn-tab-historial-entregas-eq");

    if (subTab === "nueva" || subTab === "retiro") {
      const isRetiro = subTab === "retiro";
      this.entregaEquipoMode = isRetiro ? "RETIRO" : "ENTREGA";
      const tipoInput = document.getElementById("entrega-eq-tipo-acta");
      if (tipoInput) tipoInput.value = this.entregaEquipoMode;

      if (vNueva) vNueva.style.display = "block";
      if (vHist) vHist.style.display = "none";

      if (btnNueva) btnNueva.className = isRetiro ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm";
      if (btnRetiro) {
        btnRetiro.className = isRetiro ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm";
        btnRetiro.style.background = isRetiro ? "#d97706" : "";
        btnRetiro.style.borderColor = isRetiro ? "#d97706" : "";
      }
      if (btnHist) btnHist.className = "btn btn-outline btn-sm";

      this._applyEntregaRetiroFormMode(isRetiro);

      if (this.entregaEquipoSignaturePad) {
        setTimeout(() => this.entregaEquipoSignaturePad.initCanvas(), 100);
      }
    } else {
      if (vNueva) vNueva.style.display = "none";
      if (vHist) vHist.style.display = "block";
      if (btnNueva) btnNueva.className = "btn btn-outline btn-sm";
      if (btnRetiro) {
        btnRetiro.className = "btn btn-outline btn-sm";
        btnRetiro.style.background = "";
        btnRetiro.style.borderColor = "";
      }
      if (btnHist) btnHist.className = "btn btn-primary btn-sm";
      this.loadHistorialEntregasEquipos();
    }
  },

  _applyEntregaRetiroFormMode(isRetiro) {
    const titleEl = document.getElementById("entrega-eq-form-title");
    const subEl = document.getElementById("entrega-eq-form-subtitle");
    const badgeEl = document.getElementById("entrega-eq-mode-badge");
    const basketEl = document.getElementById("entrega-eq-basket-label");
    const srvLabel = document.getElementById("entrega-eq-servicio-label");
    const recLabel = document.getElementById("entrega-eq-receptor-label");
    const obsLabel = document.getElementById("entrega-eq-obs-label");
    const obsInput = document.getElementById("entrega-eq-observaciones");
    const firmaLabel = document.getElementById("entrega-eq-firma-label");
    const firmaSub = document.getElementById("entrega-eq-firma-sub");
    const submitBtn = document.getElementById("btn-submit-entrega-equipo");
    const btnAddList = document.getElementById("btn-add-equipo-lista");

    if (isRetiro) {
      if (titleEl) titleEl.innerHTML = `<span>🔧</span> Formulario de Retiro de Equipo Médico`;
      if (subEl) subEl.textContent = "Registra el retiro de equipamiento desde un servicio clínico con ubicación actual, estado operativo y firma de conformidad.";
      if (badgeEl) {
        badgeEl.textContent = "ACTA DE RETIRO";
        badgeEl.style.background = "rgba(245, 158, 11, 0.16)";
        badgeEl.style.color = "#b45309";
      }
      if (basketEl) basketEl.innerHTML = `🔧 Equipos en este Retiro (<span id="entrega-equipos-items-count">${this.entregaEquiposCart.length}</span>)`;
      if (srvLabel) srvLabel.textContent = "Servicio Clínico de Origen:";
      if (recLabel) recLabel.textContent = "Nombre de Quien Entrega (Servicio):";
      if (obsLabel) obsLabel.textContent = "Motivo del Retiro / Estado Técnico:";
      if (obsInput) obsInput.placeholder = "Ej: Equipo retirado a taller EEMM por falla en batería / mantención preventiva.";
      if (firmaLabel) firmaLabel.textContent = "Firma de Entrega / Conformidad de Retiro:";
      if (firmaSub) firmaSub.textContent = "(Firma de quien entrega el equipo en el servicio)";
      if (btnAddList) {
        btnAddList.style.background = "#d97706";
        btnAddList.style.borderColor = "#d97706";
      }
      if (submitBtn) {
        submitBtn.style.background = "#d97706";
        submitBtn.style.borderColor = "#d97706";
        submitBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Guardar Retiro y Generar Acta PDF`;
      }
    } else {
      if (titleEl) titleEl.innerHTML = `<span>🩺</span> Formulario de Entrega de Equipo Médico`;
      if (subEl) subEl.textContent = "Ingresa los datos técnicos del equipo entregado, servicio clínico receptor, ubicación, estado y firma de conformidad.";
      if (badgeEl) {
        badgeEl.textContent = "ACTA DE ENTREGA";
        badgeEl.style.background = "rgba(14, 165, 233, 0.14)";
        badgeEl.style.color = "#0284c7";
      }
      if (basketEl) basketEl.innerHTML = `🩺 Equipos en esta Entrega (<span id="entrega-equipos-items-count">${this.entregaEquiposCart.length}</span>)`;
      if (srvLabel) srvLabel.textContent = "Servicio Clínico Destino:";
      if (recLabel) recLabel.textContent = "Nombre de Quien Recibe:";
      if (obsLabel) obsLabel.textContent = "Observaciones Técnicas / Estado de Entrega:";
      if (obsInput) obsInput.placeholder = "Ej: Equipo probado operativo con accesorios completos, calibración vigente hasta dic-2026.";
      if (firmaLabel) firmaLabel.textContent = "Firma de Recepción Conforme:";
      if (firmaSub) firmaSub.textContent = "(Firma de quien recibe el equipo médico)";
      if (btnAddList) {
        btnAddList.style.background = "#0284c7";
        btnAddList.style.borderColor = "#0284c7";
      }
      if (submitBtn) {
        submitBtn.style.background = "#0284c7";
        submitBtn.style.borderColor = "#0284c7";
        submitBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Guardar Entrega y Generar Acta PDF`;
      }
    }
  },

  populateEntregaUbicacionesDatalist() {
    const dl = document.getElementById("list-ubicaciones-entrega-eq");
    if (!dl || dl.options.length > 0) return;
    (this.serviciosClinicosOficiales || []).forEach((srv) => {
      const opt = document.createElement("option");
      opt.value = srv;
      dl.appendChild(opt);
    });
  },

  syncEntregaUbicacionFromServicio(servicio) {
    const ubiInput = document.getElementById("entrega-eq-ubicacion");
    if (!ubiInput || !servicio) return;
    if (!ubiInput.value.trim()) {
      ubiInput.value = this.entregaEquipoMode === "RETIRO" ? "EEMM - OPERACIONES" : servicio;
    }
  },

  async loadEntregaEquiposView() {
    const fDesde = document.getElementById("filtro-entrega-eq-desde");
    const fHasta = document.getElementById("filtro-entrega-eq-hasta");
    const now = new Date();
    const hoyStr = now.toISOString().slice(0, 10);
    const primerDiaMes = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);

    if (fDesde && !fDesde.value) fDesde.value = primerDiaMes;
    if (fHasta && !fHasta.value) fHasta.value = hoyStr;

    this.initEntregaEquipoAutocomplete();
    this.populateEntregaUbicacionesDatalist();

    if (this.entregaEquipoSignaturePad) {
      setTimeout(() => this.entregaEquipoSignaturePad.initCanvas(), 120);
    }
  },

  initEntregaEquipoAutocomplete() {
    const datalist = document.getElementById("list-equipos-entrega-autocomplete");
    if (!datalist) return;
    if (this.equiposBase && Array.isArray(this.equiposBase) && this.equiposBase.length > 0) {
      datalist.innerHTML = "";
      const equiposTomados = this.equiposBase.slice(0, 300);
      equiposTomados.forEach(eq => {
        const opt = document.createElement("option");
        const serieText = eq.serie ? ` [Inv: ${eq.serie}]` : "";
        opt.value = `${eq.nombre || ''} - ${eq.marca || ''} ${eq.modelo || ''}${serieText}`.trim();
        datalist.appendChild(opt);
      });
    }
  },

  handleEntregaEquipoAutosearch(val) {
    if (!val || !this.equiposBase || !Array.isArray(this.equiposBase)) return;
    const term = val.trim().toLowerCase();
    if (term.length < 3) return;

    const matched = this.equiposBase.find(eq => {
      const nombre = (eq.nombre || "").toLowerCase();
      const serie = (eq.serie || "").toLowerCase();
      const marca = (eq.marca || "").toLowerCase();
      const modelo = (eq.modelo || "").toLowerCase();
      const inv = (eq.inventario || "").toLowerCase();
      const idStr = String(eq.codigo_origen || eq.id_equipo || "");
      const fullText = `${nombre} - ${marca} ${modelo} [inv: ${serie}]`.toLowerCase();
      return fullText.includes(term) || serie === term || (inv && inv === term) || (idStr && idStr === term);
    });

    if (matched) {
      this.selectedEntregaEquipoId = matched.id_equipo || null;
      const inputNombre = document.getElementById("entrega-eq-nombre");
      const inputMarca = document.getElementById("entrega-eq-marca");
      const inputModelo = document.getElementById("entrega-eq-modelo");
      const inputSerie = document.getElementById("entrega-eq-serie");
      const inputAnio = document.getElementById("entrega-eq-anio");
      const inputInv = document.getElementById("entrega-eq-inventario");
      const inputUbi = document.getElementById("entrega-eq-ubicacion");
      const selEst = document.getElementById("entrega-eq-estado");

      if (inputNombre && matched.nombre) inputNombre.value = matched.nombre;
      if (inputMarca && matched.marca) inputMarca.value = matched.marca;
      if (inputModelo && matched.modelo) inputModelo.value = matched.modelo;
      if (inputSerie && matched.serie) inputSerie.value = matched.serie;
      if (inputInv && (matched.inventario || matched.serie || matched.codigo_origen)) {
        inputInv.value = matched.inventario || (matched.codigo_origen ? `INV-${matched.codigo_origen}` : matched.serie);
      }
      if (inputUbi && matched.ubicacion) inputUbi.value = matched.ubicacion;
      if (selEst && matched.estado) {
        if (![...selEst.options].some((o) => o.value === matched.estado)) {
          const o = document.createElement("option");
          o.value = matched.estado;
          o.textContent = matched.estado;
          selEst.appendChild(o);
        }
        selEst.value = matched.estado;
      }
      if (inputAnio) {
        if (matched.fecha_fabricacion) {
          inputAnio.value = matched.fecha_fabricacion;
        } else if (matched.detalles) {
          const matchAnio = String(matched.detalles).match(/Año\s*Fabricaci[oó]n:?\s*([0-9\-\/]{4,10})/i);
          if (matchAnio && matchAnio[1]) {
            inputAnio.value = matchAnio[1].trim();
          }
        }
      }
    }
  },

  entregaEquiposCart: [],

  addEquipoToEntregaList() {
    const nombreInput = document.getElementById("entrega-eq-nombre");
    const serieInput = document.getElementById("entrega-eq-serie");
    const invInput = document.getElementById("entrega-eq-inventario");
    const anioInput = document.getElementById("entrega-eq-anio");
    const marcaInput = document.getElementById("entrega-eq-marca");
    const modeloInput = document.getElementById("entrega-eq-modelo");
    const ubiInput = document.getElementById("entrega-eq-ubicacion");
    const estSelect = document.getElementById("entrega-eq-estado");
    const srvSelect = document.getElementById("entrega-eq-servicio");
    const autoSearch = document.getElementById("entrega-eq-autosearch");

    const nombre = nombreInput ? nombreInput.value.trim() : "";
    const rawSerie = serieInput ? serieInput.value.trim() : "";
    const rawInv = invInput ? invInput.value.trim() : "";
    const inventario = rawInv || rawSerie;
    const finalSerie = rawSerie || rawInv;
    const anio = anioInput ? anioInput.value.trim() : "";
    const marca = marcaInput ? marcaInput.value.trim() : "";
    const modelo = modeloInput ? modeloInput.value.trim() : "";
    const ubicacion = (ubiInput ? ubiInput.value.trim() : "") || (srvSelect ? srvSelect.value.trim() : "");
    const estado_equipo = estSelect ? estSelect.value.trim() : "Operativo";

    if (!nombre) {
      this.showToast("Ingresa el nombre del equipo médico para agregarlo a la lista", "warning");
      if (nombreInput) nombreInput.focus();
      return;
    }
    if (!inventario && !finalSerie) {
      this.showToast("Ingresa el N° de serie o inventario del equipo", "warning");
      if (invInput) invInput.focus();
      return;
    }

    this.entregaEquiposCart.push({
      id_equipo: this.selectedEntregaEquipoId || null,
      nombre_equipo: nombre,
      marca: marca,
      modelo: modelo,
      serie: finalSerie,
      inventario: inventario || finalSerie,
      anio_fabricacion: anio,
      ubicacion: ubicacion,
      estado_equipo: estado_equipo
    });

    this.selectedEntregaEquipoId = null;
    if (nombreInput) nombreInput.value = "";
    if (serieInput) serieInput.value = "";
    if (invInput) invInput.value = "";
    if (anioInput) anioInput.value = "";
    if (marcaInput) marcaInput.value = "";
    if (modeloInput) modeloInput.value = "";
    if (autoSearch) autoSearch.value = "";

    this.renderEntregaEquiposCart();
    this.showToast(`Equipo "${nombre}" agregado (${this.entregaEquiposCart.length} en lista)`, "success");
    if (autoSearch) autoSearch.focus();
  },

  removeEquipoFromEntregaList(idx) {
    if (idx < 0 || idx >= this.entregaEquiposCart.length) return;
    this.entregaEquiposCart.splice(idx, 1);
    this.renderEntregaEquiposCart();
  },

  renderEntregaEquiposCart() {
    const listEl = document.getElementById("entrega-equipos-items-list");
    const countEl = document.getElementById("entrega-equipos-items-count");
    if (countEl) countEl.textContent = this.entregaEquiposCart.length;
    if (!listEl) return;

    if (this.entregaEquiposCart.length === 0) {
      listEl.innerHTML = `
        <div class="entrega-basket-empty" style="font-size: 0.78rem;">
          Puedes completar los datos arriba y pulsar <strong>"Agregar Equipo a la Lista"</strong> para incluir varios equipos en una misma acta, o guardar directamente con un solo equipo.
        </div>
      `;
      return;
    }

    listEl.innerHTML = this.entregaEquiposCart.map((it, idx) => {
      const mm = [it.marca, it.modelo].filter(Boolean).join(" ");
      const badgeCls = this.getEstadoBadgeClass(it.estado_equipo || "Operativo");
      return `
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.65rem; background: var(--bg-surface); border: 1px solid var(--border); border-radius: 6px; padding: 0.55rem 0.75rem; margin-bottom: 0.45rem;">
          <div style="min-width: 0; flex: 1;">
            <div style="font-weight: 700; font-size: 0.84rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
              <span style="color: #0284c7;">#${idx + 1}</span>
              <span>${this.escapeHtml(it.nombre_equipo)}</span>
              <span class="badge ${badgeCls}" style="font-size: 0.66rem;">${this.escapeHtml(it.estado_equipo || "Operativo")}</span>
            </div>
            <div style="font-size: 0.74rem; color: var(--text-secondary); margin-top: 2px;">
              ${mm ? `<span>${this.escapeHtml(mm)}</span> · ` : ""}
              <span>Serie: <strong>${this.escapeHtml(it.serie || "S/S")}</strong></span> · 
              <span>Inv: <strong>${this.escapeHtml(it.inventario || "S/I")}</strong></span>
              ${it.anio_fabricacion ? ` · <span>Año: ${this.escapeHtml(it.anio_fabricacion)}</span>` : ""}
              ${it.ubicacion ? ` · <span>Ubic.: <strong>${this.escapeHtml(it.ubicacion)}</strong></span>` : ""}
            </div>
          </div>
          <button type="button" class="btn btn-danger btn-xs" onclick="app.removeEquipoFromEntregaList(${idx})" title="Quitar de la lista" style="padding: 4px 8px; flex-shrink: 0;">
            🗑️ Quitar
          </button>
        </div>
      `;
    }).join("");
  },

  resetEntregaEquipoForm() {
    const form = document.getElementById("form-nueva-entrega-equipo");
    if (form) form.reset();
    this.selectedEntregaEquipoId = null;
    const autoSearch = document.getElementById("entrega-eq-autosearch");
    if (autoSearch) autoSearch.value = "";
    const serieInput = document.getElementById("entrega-eq-serie");
    if (serieInput) serieInput.value = "";
    const anioInput = document.getElementById("entrega-eq-anio");
    if (anioInput) anioInput.value = "";
    const ubiInput = document.getElementById("entrega-eq-ubicacion");
    if (ubiInput) ubiInput.value = "";
    const estSelect = document.getElementById("entrega-eq-estado");
    if (estSelect) estSelect.value = "Operativo";
    this.entregaEquiposCart = [];
    this.renderEntregaEquiposCart();
    this.clearEntregaEquipoSignature();
  },

  clearEntregaEquipoSignature() {
    if (this.entregaEquipoSignaturePad) {
      this.entregaEquipoSignaturePad.clear();
    }
  },

  async submitEntregaEquipo() {
    const isRetiro = this.entregaEquipoMode === "RETIRO";
    const nombreInput = document.getElementById("entrega-eq-nombre");
    const serieInput = document.getElementById("entrega-eq-serie");
    const invInput = document.getElementById("entrega-eq-inventario");
    const anioInput = document.getElementById("entrega-eq-anio");
    const marcaInput = document.getElementById("entrega-eq-marca");
    const modeloInput = document.getElementById("entrega-eq-modelo");
    const ubiInput = document.getElementById("entrega-eq-ubicacion");
    const estSelect = document.getElementById("entrega-eq-estado");
    const servicioSelect = document.getElementById("entrega-eq-servicio");
    const receptorInput = document.getElementById("entrega-eq-receptor");
    const obsInput = document.getElementById("entrega-eq-observaciones");
    const submitBtn = document.getElementById("btn-submit-entrega-equipo");

    const nombre = nombreInput ? nombreInput.value.trim() : "";
    const rawSerie = serieInput ? serieInput.value.trim() : "";
    const rawInv = invInput ? invInput.value.trim() : "";
    const inventario = rawInv || rawSerie;
    const finalSerie = rawSerie || rawInv;
    const anio = anioInput ? anioInput.value.trim() : "";
    const marca = marcaInput ? marcaInput.value.trim() : "";
    const modelo = modeloInput ? modeloInput.value.trim() : "";
    const servicio = servicioSelect ? servicioSelect.value.trim() : "";
    const ubicacion = (ubiInput ? ubiInput.value.trim() : "") || servicio;
    const estado_equipo = estSelect ? estSelect.value.trim() : "Operativo";
    const receptor = receptorInput ? receptorInput.value.trim() : "";
    const obs = obsInput ? obsInput.value.trim() : "";

    const itemsToSend = [...this.entregaEquiposCart];
    if (nombre || inventario || finalSerie) {
      if (!nombre) {
        this.showToast("Ingresa el nombre del equipo médico pendiente o limpia el campo", "warning");
        if (nombreInput) nombreInput.focus();
        return;
      }
      if (!inventario && !finalSerie) {
        this.showToast("Ingresa el N° de serie o inventario del equipo pendiente", "warning");
        if (invInput) invInput.focus();
        return;
      }
      itemsToSend.push({
        id_equipo: this.selectedEntregaEquipoId || null,
        nombre_equipo: nombre,
        marca: marca,
        modelo: modelo,
        serie: finalSerie,
        inventario: inventario || finalSerie,
        anio_fabricacion: anio,
        ubicacion: ubicacion,
        estado_equipo: estado_equipo
      });
    }

    if (itemsToSend.length === 0) {
      this.showToast("Debes ingresar o agregar al menos un equipo médico", "warning");
      if (nombreInput) nombreInput.focus();
      return;
    }

    if (!servicio) {
      this.showToast(isRetiro ? "Selecciona el servicio clínico de origen" : "Selecciona el servicio clínico de destino", "warning");
      if (servicioSelect) servicioSelect.focus();
      return;
    }
    if (!ubicacion) {
      this.showToast("Ingresa la ubicación actual o destino del equipo", "warning");
      if (ubiInput) ubiInput.focus();
      return;
    }
    if (!receptor) {
      this.showToast(isRetiro ? "Ingresa el nombre de quien entrega el equipo" : "Ingresa el nombre del funcionario que recibe el equipo", "warning");
      if (receptorInput) receptorInput.focus();
      return;
    }

    if (!this.entregaEquipoSignaturePad || this.entregaEquipoSignaturePad.isEmpty()) {
      this.showToast("Debe registrar la firma digital de conformidad en el recuadro", "warning");
      return;
    }

    const firmaData = this.entregaEquipoSignaturePad.toDataURL();
    const usuarioEntrega = (this.currentUser && (this.currentUser.nombre || this.currentUser.username)) || "Técnico EEMM";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm" style="width:14px;height:14px;border-width:2px;"></span> Guardando y generando acta PDF...`;
    }

    try {
      const res = await fetch("/api/entregas-equipos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo_acta: this.entregaEquipoMode,
          items: itemsToSend,
          servicio: servicio,
          ubicacion: ubicacion,
          estado_equipo: estado_equipo,
          nombre_receptor: receptor,
          usuario_entrega: usuarioEntrega,
          firma_data: firmaData,
          observaciones: obs
        })
      });

      let data = null;
      try { data = await res.json(); } catch (e) {}

      if (!res.ok) {
        throw new Error((data && data.detail) || `Error ${res.status} al registrar el acta`);
      }

      // Sincronizar catálogo en memoria si algún equipo cambió estado/ubicación
      if (data && Array.isArray(data.items) && Array.isArray(this.equiposBase)) {
        data.items.forEach((it) => {
          if (it.id_equipo) {
            const idx = this.equiposBase.findIndex((x) => Number(x.id_equipo) === Number(it.id_equipo));
            if (idx !== -1) {
              this.equiposBase[idx].estado = it.estado_equipo || data.estado_equipo;
              this.equiposBase[idx].ubicacion = it.ubicacion || data.ubicacion;
            }
          }
        });
      }

      const eqWord = itemsToSend.length > 1 ? `${itemsToSend.length} equipos` : "equipo";
      this.showToast(
        isRetiro ? `Acta de retiro de ${eqWord} registrada con éxito` : `Acta de entrega de ${eqWord} registrada con éxito`,
        "success"
      );

      if (data && data.id) {
        const folioClean = (data.folio || `EQ_${data.id}`).replace('/', '_');
        this.downloadEntregaEquipoPdf(data.id, folioClean, this.entregaEquipoMode);
      }

      this.resetEntregaEquipoForm();
      this.switchEntregaEquiposSubTab("historial");

    } catch (err) {
      console.error("Error al registrar acta de equipo:", err);
      this.showToast(err.message || "Error al registrar el acta de equipo", "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        this._applyEntregaRetiroFormMode(this.entregaEquipoMode === "RETIRO");
      }
    }
  },

  async loadHistorialEntregasEquipos() {
    const fTipo = document.getElementById("filtro-entrega-eq-tipo");
    const fDesde = document.getElementById("filtro-entrega-eq-desde");
    const fHasta = document.getElementById("filtro-entrega-eq-hasta");
    const fServicio = document.getElementById("filtro-entrega-eq-servicio");
    const fQ = document.getElementById("filtro-entrega-eq-q");
    const tbody = document.getElementById("entrega-equipos-historial-tbody");
    const kpiBar = document.getElementById("entrega-equipos-kpi-bar");

    if (!tbody) return;

    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <span class="spinner-border spinner-border-sm" style="width:16px;height:16px;border-width:2px;"></span> Cargando historial de entregas y retiros...
        </td>
      </tr>
    `;

    const tipoActa = fTipo ? fTipo.value.trim() : "";
    const desde = fDesde ? fDesde.value.trim() : "";
    const hasta = fHasta ? fHasta.value.trim() : "";
    const servicio = fServicio ? fServicio.value.trim() : "";
    const q = fQ ? fQ.value.trim() : "";

    const params = new URLSearchParams();
    if (tipoActa) params.append("tipo_acta", tipoActa);
    if (desde) params.append("fecha_inicio", desde);
    if (hasta) params.append("fecha_fin", hasta);
    if (servicio) params.append("servicio", servicio);
    if (q) params.append("q", q);
    params.append("limit", 200);

    try {
      const res = await fetch(`/api/entregas-equipos?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar entregas y retiros");
      const rows = await res.json();
      this.entregasEquiposData = Array.isArray(rows) ? rows : [];

      const totalActas = this.entregasEquiposData.length;
      const totalRetiros = this.entregasEquiposData.filter(e => (e.tipo_acta || "").toUpperCase() === "RETIRO" || String(e.folio || "").toUpperCase().startsWith("RET-")).length;
      const totalEntregas = totalActas - totalRetiros;
      const totalEquiposCount = this.entregasEquiposData.reduce((acc, e) => acc + ((Array.isArray(e.items) && e.items.length > 0) ? e.items.length : 1), 0);
      const serviciosUnicos = new Set(this.entregasEquiposData.map(e => e.servicio).filter(Boolean));

      if (kpiBar) {
        kpiBar.innerHTML = `
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Actas de Entrega</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #0284c7; margin-top: 2px;">${totalEntregas}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Actas de Retiro</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #d97706; margin-top: 2px;">${totalRetiros}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Equipos Movilizados</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: var(--primary); margin-top: 2px;">${totalEquiposCount}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Servicios Involucrados</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #10b981; margin-top: 2px;">${serviciosUnicos.size} áreas</div>
          </div>
        `;
      }

      if (totalActas === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="11" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-tertiary);">
              <div style="font-size: 1.75rem; margin-bottom: 0.4rem;">🩺</div>
              <div style="font-weight: 600; color: var(--text-secondary);">No se encontraron actas en este período.</div>
              <div style="font-size: 0.78rem; margin-top: 4px;">Ajusta los filtros o registra una nueva entrega o retiro desde el formulario.</div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = this.entregasEquiposData.map(e => {
        const fecha = e.fecha_fmt || e.fecha || "";
        const folio = e.folio || `ENT-EQ-${e.id}`;
        const tipoActa = ((e.tipo_acta || "").toUpperCase() === "RETIRO" || folio.toUpperCase().startsWith("RET-")) ? "RETIRO" : "ENTREGA";
        const isRetiro = tipoActa === "RETIRO";
        const estadoEq = e.estado_equipo || "Operativo";
        const ubicacionEq = e.ubicacion || e.servicio || "";
        const badgeTipo = isRetiro
          ? `<span class="badge" style="background: rgba(245, 158, 11, 0.16); color: #b45309; font-weight: 700;">RETIRO</span>`
          : `<span class="badge" style="background: rgba(14, 165, 233, 0.14); color: #0284c7; font-weight: 700;">ENTREGA</span>`;
        const badgeEstado = `<span class="badge ${this.getEstadoBadgeClass(estadoEq)}">${this.escapeHtml(estadoEq)}</span>`;

        const firmaThumb = e.firma_data
          ? `<img src="${e.firma_data}" alt="Firma" style="max-height: 28px; max-width: 75px; object-fit: contain; background: white; border: 1px solid var(--border-subtle); border-radius: 3px; padding: 1px; cursor: pointer;" onclick="app.showFirmaModal('${this.escapeHtml(e.firma_data)}', '${this.escapeHtml(folio)}')">`
          : `<span style="font-size: 0.7rem; color: var(--text-tertiary);">(Sin firma)</span>`;

        const itemsArr = Array.isArray(e.items) && e.items.length > 0 ? e.items : null;
        let eqHtml = "";
        let invHtml = "";

        if (itemsArr && itemsArr.length > 1) {
          eqHtml = `
            <div style="font-weight: 700; font-size: 0.8rem; color: ${isRetiro ? '#b45309' : '#0284c7'}; margin-bottom: 2px;">${itemsArr.length} equipos:</div>
            <ul style="margin: 0; padding-left: 1rem; font-size: 0.76rem; color: var(--text-primary); line-height: 1.35;">
              ${itemsArr.map(it => {
                const mm = [it.marca, it.modelo].filter(Boolean).join(" ");
                return `<li><strong>${this.escapeHtml(it.nombre_equipo || '')}</strong>${mm ? ` <span style="color:var(--text-secondary);">(${this.escapeHtml(mm)})</span>` : ''}</li>`;
              }).join('')}
            </ul>
          `;
          invHtml = `
            <div style="display: flex; flex-direction: column; gap: 3px;">
              ${itemsArr.map(it => `<span class="badge badge-subtle" style="font-family: monospace; font-size: 0.7rem; font-weight: 700;">${this.escapeHtml(it.serie || it.inventario || 'S/I')}</span>`).join('')}
            </div>
          `;
        } else {
          const single = itemsArr ? itemsArr[0] : e;
          const marcaModelo = [single.marca, single.modelo].filter(Boolean).join(" ");
          const eqDetails = marcaModelo ? `<div style="font-size: 0.72rem; color: var(--text-secondary);">${this.escapeHtml(marcaModelo)}</div>` : "";
          eqHtml = `<strong style="color: var(--text-primary); font-size: 0.825rem;">${this.escapeHtml(single.nombre_equipo || e.nombre_equipo || '')}</strong>${eqDetails}`;
          invHtml = `<span class="badge badge-subtle" style="font-family: monospace; font-size: 0.75rem; font-weight: 700;">${this.escapeHtml(single.serie || single.inventario || e.inventario || 'S/I')}</span>`;
        }

        const obsHtml = e.observaciones ? `<div style="font-size: 0.7rem; color: var(--text-tertiary); font-style: italic; margin-top: 2px;">${this.escapeHtml(e.observaciones)}</div>` : "";

        return `
          <tr>
            <td>${badgeTipo}</td>
            <td>
              <span class="badge" style="background: ${isRetiro ? 'rgba(245, 158, 11, 0.12)' : 'rgba(14, 165, 233, 0.12)'}; color: ${isRetiro ? '#b45309' : '#0284c7'}; font-weight: 700; font-family: monospace;">
                ${this.escapeHtml(folio)}
              </span>
            </td>
            <td style="font-size: 0.78rem; color: var(--text-secondary); white-space: nowrap;">
              ${this.escapeHtml(fecha)}
            </td>
            <td>
              ${eqHtml}
              ${obsHtml}
            </td>
            <td>
              ${invHtml}
            </td>
            <td>
              <div style="font-weight: 600; color: var(--text-primary); font-size: 0.8rem;">
                ${this.escapeHtml(e.servicio || '')}
              </div>
              <div style="font-size: 0.72rem; color: var(--primary); margin-top: 2px;">
                📍 ${this.escapeHtml(ubicacionEq || '-')}
              </div>
            </td>
            <td>${badgeEstado}</td>
            <td>
              <div style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">
                ${this.escapeHtml(e.nombre_receptor || '')}
              </div>
            </td>
            <td style="font-size: 0.78rem; color: var(--text-secondary);">
              ${this.escapeHtml(e.usuario_entrega || 'Técnico EEMM')}
            </td>
            <td style="text-align: center;">
              ${firmaThumb}
            </td>
            <td style="text-align: center; white-space: nowrap;">
              <button type="button" class="btn btn-outline btn-xs" onclick="app.openActaEstadoModal(${e.id})" title="Cambiar estado o ubicación en acta (actualiza historial del equipo)" style="padding: 4px 7px; font-weight: 600;">
                🔄 Estado
              </button>
              <button type="button" class="btn btn-outline btn-xs" onclick="app.downloadEntregaEquipoPdf(${e.id}, '${this.escapeHtml(folio)}', '${tipoActa}')" title="Descargar acta oficial en PDF" style="display: inline-flex; align-items: center; gap: 3px; padding: 4px 7px; margin-left: 3px; font-weight: 600;">
                📄 PDF
              </button>
              <button type="button" class="btn btn-danger btn-xs" onclick="app.deleteEntregaEquipo(${e.id})" title="Eliminar acta" style="padding: 4px 7px; margin-left: 3px;">
                🗑️
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (err) {
      console.error("Error al cargar historial de entregas/retiros:", err);
      tbody.innerHTML = `
        <tr>
          <td colspan="11" style="text-align: center; padding: 2rem; color: var(--danger, #ef4444);">
            No fue posible cargar el historial: ${this.escapeHtml(err.message || 'Error del servidor')}
          </td>
        </tr>
      `;
    }
  },

  openActaEstadoModal(idActa) {
    const acta = (this.entregasEquiposData || []).find((a) => Number(a.id) === Number(idActa));
    if (!acta) return;
    const modal = document.getElementById("modal-acta-estado");
    if (!modal) return;
    this.populateEntregaUbicacionesDatalist();

    document.getElementById("mae-acta-id").value = acta.id;
    document.getElementById("mae-estado").value = acta.estado_equipo || "Operativo";
    document.getElementById("mae-ubicacion").value = acta.ubicacion || acta.servicio || "";
    document.getElementById("mae-observaciones").value = acta.observaciones || "";
    const sub = document.getElementById("modal-acta-estado-sub");
    if (sub) sub.textContent = `Folio ${acta.folio || acta.id} · ${acta.nombre_equipo || ''}`;

    modal.classList.add("active");
  },

  closeActaEstadoModal() {
    const modal = document.getElementById("modal-acta-estado");
    if (modal) modal.classList.remove("active");
  },

  async submitActaEstadoUpdate() {
    const idActa = document.getElementById("mae-acta-id").value;
    const estado_equipo = document.getElementById("mae-estado").value;
    const ubicacion = document.getElementById("mae-ubicacion").value.trim();
    const observaciones = document.getElementById("mae-observaciones").value.trim();
    const usuario_entrega = (this.currentUser && (this.currentUser.nombre || this.currentUser.username)) || "Técnico EEMM";
    const btn = document.getElementById("btn-save-acta-estado");

    if (btn) btn.disabled = true;
    try {
      const res = await fetch(`/api/entregas-equipos/${idActa}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado_equipo, ubicacion, observaciones, usuario_entrega })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "No se pudo actualizar el estado");

      // Actualizar caché local de equipos si corresponde
      if (data.acta && Array.isArray(data.acta.items) && Array.isArray(this.equiposBase)) {
        data.acta.items.forEach((it) => {
          if (it.id_equipo) {
            const idx = this.equiposBase.findIndex((x) => Number(x.id_equipo) === Number(it.id_equipo));
            if (idx !== -1) {
              this.equiposBase[idx].estado = estado_equipo;
              if (ubicacion) this.equiposBase[idx].ubicacion = ubicacion;
            }
          }
        });
      }

      this.closeActaEstadoModal();
      this.showToast("Estado y ubicación actualizados en acta e historial del equipo", "success");
      this.loadHistorialEntregasEquipos();
    } catch (err) {
      this.showToast(err.message || "Error actualizando estado en acta", "error");
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  downloadEntregaEquipoPdf(id, folio, tipoActa = "ENTREGA") {
    const folioClean = (folio || `EQ_${id}`).replace('/', '_');
    const isRetiro = (tipoActa || "").toUpperCase() === "RETIRO" || folioClean.toUpperCase().startsWith("RET-");
    const filename = `${isRetiro ? "Acta_Retiro" : "Acta_Entrega"}_${folioClean}.pdf`;
    const userIdParam = (this.currentUser && this.currentUser.id) ? `&user_id=${this.currentUser.id}` : '';
    this.handlePdfDownloadOrView(`/api/entregas-equipos/${id}/pdf?download=true${userIdParam}`, filename);
  },

  exportEntregasEquiposPdf() {
    const fTipo = document.getElementById("filtro-entrega-eq-tipo");
    const fDesde = document.getElementById("filtro-entrega-eq-desde");
    const fHasta = document.getElementById("filtro-entrega-eq-hasta");
    const fServicio = document.getElementById("filtro-entrega-eq-servicio");
    const fQ = document.getElementById("filtro-entrega-eq-q");

    const tipoActa = fTipo ? fTipo.value.trim() : "";
    const desde = fDesde ? fDesde.value.trim() : "";
    const hasta = fHasta ? fHasta.value.trim() : "";
    const servicio = fServicio ? fServicio.value.trim() : "";
    const q = fQ ? fQ.value.trim() : "";

    const params = new URLSearchParams();
    if (tipoActa) params.append("tipo_acta", tipoActa);
    if (desde) params.append("fecha_inicio", desde);
    if (hasta) params.append("fecha_fin", hasta);
    if (servicio) params.append("servicio", servicio);
    if (q) params.append("q", q);
    params.append("download", "true");

    const url = `/api/entregas-equipos/export/pdf?${params.toString()}`;
    const fIni = desde || "inicio";
    const fFin = hasta || "actual";
    const srvSlug = servicio ? `_${servicio.replace(/ /g, '_')}` : "";
    const filename = `Reporte_Entregas_Retiros_Equipos${srvSlug}_${fIni}_${fFin}.pdf`;

    this.handlePdfDownloadOrView(url, filename);
  },

  async deleteEntregaEquipo(id) {
    if (!confirm("¿Estás seguro de que deseas eliminar esta acta?")) {
      return;
    }
    try {
      const res = await fetch(`/api/entregas-equipos/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Error al eliminar");
      }
      this.showToast("Acta eliminada correctamente", "success");
      this.loadHistorialEntregasEquipos();
    } catch (err) {
      this.showToast(err.message || "Error al eliminar acta", "error");
    }
  },

  showFirmaModal(firmaData, folio) {
    if (!firmaData) return;
    const modalBody = document.getElementById("modal-body");
    const modalTitle = document.getElementById("modal-title");
    const modalBtnOpen = document.getElementById("modal-btn-open-pdf");
    const modalBtnDl = document.getElementById("modal-btn-download-pdf");

    if (modalBtnOpen) modalBtnOpen.style.display = "none";
    if (modalBtnDl) modalBtnDl.style.display = "none";
    if (modalTitle) modalTitle.textContent = `Firma de Recepción Conforme - ${folio || 'Acta'}`;

    if (modalBody) {
      modalBody.innerHTML = `
        <div style="text-align: center; padding: 1.5rem 1rem;">
          <div style="display: inline-block; background: white; border: 1px solid var(--border); border-radius: 8px; padding: 1rem; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
            <img src="${firmaData}" alt="Firma" style="max-width: 100%; max-height: 250px; display: block; margin: 0 auto;">
          </div>
          <p style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 1rem;">
            Firma estampada digitalmente por el funcionario receptor en el momento de la entrega.
          </p>
        </div>
      `;
    }

    const modal = document.getElementById("modal-detalle");
    if (modal) modal.style.display = "flex";
  },

  /* ==========================================================================
     MÓDULO: TAREAS DIARIAS POR TÉCNICO (BORRADOR EDITABLE, CIERRE DIARIO Y PDFs)
     ========================================================================== */
  currentTareaDiariaReport: null,

  _formatLocalDateYMD(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  _getCurrentTimeHHMM() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  },

  switchTareasDiariasSubTab(subTab) {
    const tabConfig = {
      registro: { view: "tareas-diarias-subview-registro", btn: "btn-tab-td-registro", color: "#7c3aed" },
      pendientes: { view: "tareas-diarias-subview-pendientes", btn: "btn-tab-td-pendientes", color: "#d97706" },
      resueltas: { view: "tareas-diarias-subview-resueltas", btn: "btn-tab-td-resueltas", color: "#10b981" },
      reportes: { view: "tareas-diarias-subview-reportes", btn: "btn-tab-td-reportes", color: "#7c3aed" }
    };

    Object.entries(tabConfig).forEach(([key, cfg]) => {
      const viewEl = document.getElementById(cfg.view);
      const btnEl = document.getElementById(cfg.btn);
      const active = key === subTab;
      if (viewEl) viewEl.style.display = active ? "block" : "none";
      if (btnEl) {
        btnEl.className = active ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm";
        btnEl.style.background = active ? cfg.color : "";
        btnEl.style.borderColor = active ? cfg.color : "";
        btnEl.style.color = active ? "white" : "";
      }
    });

    if (subTab === "pendientes") {
      this.loadTareasPendientes();
    } else if (subTab === "resueltas") {
      this.loadTareasResueltas();
    } else if (subTab === "reportes") {
      this.loadHistorialTareasDiarias();
    }
  },

  setTareasWeekPreset(preset = "current") {
    const now = new Date();
    const day = now.getDay(); // 0=Dom, 1=Lun, ...
    const diffToMon = (day === 0 ? -6 : 1 - day) - (preset === "previous" ? 7 : 0);
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

    const fDesde = document.getElementById("td-rep-sem-desde");
    const fHasta = document.getElementById("td-rep-sem-hasta");
    if (fDesde) fDesde.value = this._formatLocalDateYMD(monday);
    if (fHasta) fHasta.value = this._formatLocalDateYMD(sunday);

    this.loadHistorialTareasDiarias();
  },

  async loadTecnicosTareasSelects() {
    const activeSel = document.getElementById("td-active-tecnico");
    const filterSelects = ["td-rep-tecnico", "td-pend-tecnico", "td-res-tecnico"]
      .map(id => document.getElementById(id))
      .filter(Boolean);
    const currentName = (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "Técnico EEMM";
    const canSwitchTech = this.currentUser && (this.currentUser.rol === "administrador" || this.currentUser.rol === "ingeniero");

    let tecnicos = [];
    try {
      const res = await fetch("/api/tareas-diarias/tecnicos");
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) tecnicos = list;
      }
    } catch (e) {
      console.warn("No se pudo cargar lista de técnicos:", e);
    }

    if (!tecnicos.some(t => t.toLowerCase() === currentName.toLowerCase())) {
      tecnicos.unshift(currentName);
    }

    if (activeSel) {
      const prevVal = activeSel.value;
      activeSel.innerHTML = "";
      tecnicos.forEach(t => {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = t;
        activeSel.appendChild(opt);
      });
      activeSel.value = (prevVal && tecnicos.includes(prevVal)) ? prevVal : currentName;
      activeSel.disabled = !canSwitchTech;
      activeSel.title = canSwitchTech
        ? "Puedes seleccionar cualquier técnico para revisar o completar su jornada"
        : "Técnico logueado en la sesión actual";
    }

    filterSelects.forEach((sel) => {
      const prevVal = sel.value;
      sel.innerHTML = '<option value="">-- Todos los Técnicos --</option>';
      tecnicos.forEach(t => {
        const opt = document.createElement("option");
        opt.value = t;
        opt.textContent = t;
        sel.appendChild(opt);
      });
      if (prevVal && tecnicos.includes(prevVal)) {
        sel.value = prevVal;
      } else if (!canSwitchTech) {
        sel.value = currentName;
      }
    });
  },

  _formatIntervaloHoras(horaIni, horaFin) {
    const ini = (horaIni || "").trim();
    const fin = (horaFin || "").trim();
    if (!ini && !fin) return "--:--";
    if (ini && !fin) return `${ini} · ⏳ En Proceso`;
    if (!ini && fin) return `Fin: ${fin}`;

    // Ambos están presentes: calcular minutos de duración
    try {
      const pIni = ini.split(":");
      const pFin = fin.split(":");
      const h1 = parseInt(pIni[0], 10);
      const m1 = parseInt(pIni[1], 10);
      const h2 = parseInt(pFin[0], 10);
      const m2 = parseInt(pFin[1], 10);
      if (!isNaN(h1) && !isNaN(m1) && !isNaN(h2) && !isNaN(m2)) {
        let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff < 0) diff += 24 * 60; // Si cruzó la medianoche
        if (diff === 0) return `${ini} a ${fin}`;
        const hrs = Math.floor(diff / 60);
        const mins = diff % 60;
        let durStr = "";
        if (hrs > 0 && mins > 0) durStr = `${hrs}h ${mins}m`;
        else if (hrs > 0) durStr = `${hrs}h`;
        else durStr = `${mins}m`;
        return `${ini} a ${fin} (${durStr})`;
      }
    } catch (e) {}
    return `${ini} a ${fin}`;
  },

  handleTareaHoraFinInput(val) {
    const estSel = document.getElementById("td-item-estado");
    const hasFin = Boolean(val && val.trim());
    if (estSel) {
      if (hasFin) {
        if (estSel.value === "En Proceso") {
          estSel.value = "Completada";
        }
      } else {
        if (estSel.value === "Completada") {
          estSel.value = "En Proceso";
        }
      }
      this.handleTareaEstadoChange(estSel.value);
    }
  },

  handleTareaEstadoChange(val) {
    const editIdEl = document.getElementById("td-edit-item-id");
    const isEditing = Boolean(editIdEl && editIdEl.value.trim());
    if (isEditing) return; // En modo edición no cambiamos el texto del botón

    const btnText = document.getElementById("btn-td-save-item-text");
    if (!btnText) return;

    if (val === "En Proceso") {
      btnText.textContent = "▶️ Cargar Tarea (En Proceso)";
    } else if (val === "Completada") {
      btnText.textContent = "✅ Agregar Tarea Completada";
    } else {
      btnText.textContent = "⚠️ Registrar Tarea (Pendiente)";
    }
  },

  async loadTareasDiariasView() {
    const now = new Date();
    const todayStr = this._formatLocalDateYMD(now);
    const firstDayMonthStr = this._formatLocalDateYMD(new Date(now.getFullYear(), now.getMonth(), 1));
    const fJornada = document.getElementById("td-fecha-jornada");
    const fDiario = document.getElementById("td-rep-diario-fecha");
    const fSemDesde = document.getElementById("td-rep-sem-desde");
    const fSemHasta = document.getElementById("td-rep-sem-hasta");
    const fResDesde = document.getElementById("td-res-desde");
    const fResHasta = document.getElementById("td-res-hasta");
    const horaInput = document.getElementById("td-item-hora");
    const horaFinInput = document.getElementById("td-item-hora-fin");
    const estInput = document.getElementById("td-item-estado");

    if (fJornada && !fJornada.value) fJornada.value = todayStr;
    if (fDiario && !fDiario.value) fDiario.value = todayStr;
    if (fResDesde && !fResDesde.value) fResDesde.value = firstDayMonthStr;
    if (fResHasta && !fResHasta.value) fResHasta.value = todayStr;
    if (horaInput && !horaInput.value) horaInput.value = this._getCurrentTimeHHMM();
    if (horaFinInput && !horaFinInput.value) horaFinInput.value = "";
    if (estInput && !estInput.value) estInput.value = "En Proceso";
    this.handleTareaEstadoChange(estInput ? estInput.value : "En Proceso");

    if (fSemDesde && fSemHasta && (!fSemDesde.value || !fSemHasta.value)) {
      const day = now.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
      const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
      fSemDesde.value = this._formatLocalDateYMD(monday);
      fSemHasta.value = this._formatLocalDateYMD(sunday);
    }

    // Asegurar catálogo oficial de 50 servicios en select de Tareas Diarias
    const servSel = document.getElementById("td-item-servicio");
    if (servSel && servSel.options.length <= 1 && Array.isArray(this.serviciosClinicosOficiales)) {
      servSel.innerHTML = '<option value="">-- Selecciona el Servicio Clínico --</option>';
      this.serviciosClinicosOficiales.forEach(s => {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        servSel.appendChild(opt);
      });
    }

    // Poblar autocompletado de equipos
    const eqDatalist = document.getElementById("list-equipos-td-autocomplete");
    if (eqDatalist && eqDatalist.options.length === 0 && Array.isArray(this.equiposBase)) {
      this.equiposBase.slice(0, 300).forEach(eq => {
        const opt = document.createElement("option");
        opt.value = `${eq.nombre || ''} ${eq.marca || ''} ${eq.modelo || ''}${eq.serie ? ` (${eq.serie})` : ''}`.trim();
        eqDatalist.appendChild(opt);
      });
    }

    await this.loadTecnicosTareasSelects();
    await Promise.all([
      this.loadTareaDiariaActual(),
      this.refreshTareasPendientesYResueltasCounters()
    ]);
  },

  async loadTareaDiariaActual() {
    const tecSel = document.getElementById("td-active-tecnico");
    const fechaInput = document.getElementById("td-fecha-jornada");
    const tecnico = (tecSel && tecSel.value.trim()) || (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "Técnico EEMM";
    const fecha = (fechaInput && fechaInput.value.trim()) || this._formatLocalDateYMD(new Date());

    this.cancelEditTareaItem(true);

    try {
      const params = new URLSearchParams({ tecnico, fecha });
      const res = await fetch(`/api/tareas-diarias/actual?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar tareas del día");
      this.currentTareaDiariaReport = await res.json();
      this.renderTareaDiariaActual();
    } catch (err) {
      console.error("Error cargando jornada diaria:", err);
      this.showToast(err.message || "Error al cargar la jornada diaria", "error");
    }
  },

  renderTareaDiariaActual() {
    const rep = this.currentTareaDiariaReport || { estado: "BORRADOR", items: [], observaciones_generales: "" };
    const items = Array.isArray(rep.items) ? rep.items : [];
    const isFinalizado = rep.estado === "FINALIZADO";

    const badgeCont = document.getElementById("td-estado-badge-container");
    const bannerFin = document.getElementById("td-banner-finalizado");
    const finTit = document.getElementById("td-finalizado-titulo");
    const finSub = document.getElementById("td-finalizado-sub");
    const formCard = document.getElementById("td-form-card");
    const obsInput = document.getElementById("td-obs-generales");
    const btnFinalizar = document.getElementById("btn-td-finalizar");
    const editHint = document.getElementById("td-edit-hint");
    const countSpan = document.getElementById("td-items-count");
    const listCont = document.getElementById("td-items-list-container");

    if (badgeCont) {
      if (isFinalizado) {
        badgeCont.innerHTML = `
          <span class="badge" style="background: rgba(16, 185, 129, 0.14); color: #059669; font-weight: 700; padding: 0.45rem 0.8rem;">
            🔒 Reporte Realizado · ${this.escapeHtml(rep.folio || "OFICIAL")}
          </span>
        `;
      } else {
        badgeCont.innerHTML = `
          <span class="badge" style="background: rgba(124, 58, 237, 0.14); color: #7c3aed; font-weight: 700; padding: 0.45rem 0.8rem;">
            📝 Borrador Editable (${items.length} tareas)
          </span>
        `;
      }
    }

    if (bannerFin) {
      bannerFin.style.display = isFinalizado ? "flex" : "none";
      if (isFinalizado) {
        if (finTit) finTit.textContent = `Reporte Diario Realizado · Folio ${rep.folio || ""}`;
        if (finSub) finSub.textContent = `Cerrado el ${rep.fecha_cierre_fmt || rep.fecha_fmt || ""}. Las tareas registradas ya no pueden ser editadas.`;
      }
    }

    if (formCard) {
      formCard.style.display = isFinalizado ? "none" : "block";
    }
    if (btnFinalizar) {
      btnFinalizar.style.display = isFinalizado ? "none" : "inline-flex";
    }
    if (obsInput) {
      obsInput.value = rep.observaciones_generales || "";
      obsInput.disabled = isFinalizado;
    }
    if (editHint) {
      editHint.textContent = isFinalizado
        ? "Reporte cerrado: modo solo lectura."
        : "Puedes editar o eliminar estas tareas hasta presionar «Realizar Reporte Diario».";
    }
    if (countSpan) countSpan.textContent = items.length;

    if (!listCont) return;
    if (items.length === 0) {
      listCont.innerHTML = `
        <div style="text-align: center; padding: 2rem 1rem; border: 1px dashed var(--border); border-radius: var(--radius-md); color: var(--text-tertiary);">
          <div style="font-size: 1.75rem; margin-bottom: 0.35rem;">📝</div>
          <div style="font-weight: 600; color: var(--text-secondary);">Aún no has registrado trabajos para esta fecha.</div>
          <div style="font-size: 0.78rem; margin-top: 3px;">Completa el formulario superior para agregar tu primera tarea del día.</div>
        </div>
      `;
      return;
    }

    listCont.innerHTML = items.map((it, idx) => {
      const est = it.estado_tarea || (it.hora_fin ? "Completada" : "En Proceso");
      const isEnProceso = est === "En Proceso";
      const estStyle = est === "Completada"
        ? "background: rgba(16, 185, 129, 0.12); color: #059669;"
        : (isEnProceso ? "background: rgba(245, 158, 11, 0.14); color: #d97706;" : "background: rgba(239, 68, 68, 0.12); color: #dc2626;");

      const timeLabel = this._formatIntervaloHoras(it.hora, it.hora_fin);

      const btnTerminar = (isEnProceso && !isFinalizado) ? `
        <button type="button" class="btn btn-sm" onclick="app.openFinalizarTareaModal(${it.id})" title="Registrar hora de término y completar tarea" style="background: #10b981; border-color: #10b981; color: white; font-weight: 700; padding: 4px 10px; font-size: 0.78rem; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 1px 2px rgba(16, 185, 129, 0.25);">
          ⏱️ Colocar Término
        </button>
      ` : "";

      const actionsHtml = isFinalizado ? "" : `
        <div style="display: flex; gap: 0.35rem; align-items: center; flex-shrink: 0; flex-wrap: wrap;">
          ${btnTerminar}
          <button type="button" class="btn btn-outline btn-xs" onclick="app.editTareaItem(${it.id})" title="Editar tarea" style="padding: 4px 8px; font-weight: 600;">
            ✏️ Editar
          </button>
          <button type="button" class="btn btn-danger btn-xs" onclick="app.deleteTareaItem(${it.id})" title="Eliminar tarea" style="padding: 4px 8px;">
            🗑️
          </button>
        </div>
      `;

      return `
        <div style="background: var(--bg-subtle); border: 1px solid var(--border); ${isEnProceso ? 'border-left: 4px solid #f59e0b;' : ''} border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 0.65rem; display: flex; justify-content: space-between; align-items: flex-start; gap: 0.85rem; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 240px;">
            <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
              <span class="badge" style="background: rgba(124, 58, 237, 0.12); color: #7c3aed; font-weight: 700; font-family: monospace;">
                #${idx + 1} · ${this.escapeHtml(timeLabel)}
              </span>
              <span class="badge" style="background: rgba(14, 165, 233, 0.12); color: #0284c7; font-weight: 700;">
                ${this.escapeHtml(it.servicio || "")}
              </span>
              <span class="badge" style="${estStyle} font-weight: 700;">
                ${isEnProceso ? "⏳ " : (est === "Completada" ? "✅ " : "⚠️ ")}${this.escapeHtml(est)}
              </span>
              <span style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">
                ${this.escapeHtml(it.tipo_tarea || "")}
              </span>
            </div>
            ${it.equipo ? `<div style="font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 0.25rem;"><strong>Equipo / Ref.:</strong> ${this.escapeHtml(it.equipo)}</div>` : ""}
            <div style="font-size: 0.86rem; color: var(--text-primary); line-height: 1.45; white-space: pre-wrap;">${this.escapeHtml(it.descripcion || "")}</div>
          </div>
          ${actionsHtml}
        </div>
      `;
    }).join("");
  },

  async saveTareaDiariaItem() {
    const editIdEl = document.getElementById("td-edit-item-id");
    const horaEl = document.getElementById("td-item-hora");
    const horaFinEl = document.getElementById("td-item-hora-fin");
    const servEl = document.getElementById("td-item-servicio");
    const tipoEl = document.getElementById("td-item-tipo");
    const eqEl = document.getElementById("td-item-equipo");
    const descEl = document.getElementById("td-item-descripcion");
    const estEl = document.getElementById("td-item-estado");
    const btnSave = document.getElementById("btn-td-save-item");
    const tecSel = document.getElementById("td-active-tecnico");
    const fechaEl = document.getElementById("td-fecha-jornada");

    const editId = editIdEl ? editIdEl.value.trim() : "";
    const servicio = servEl ? servEl.value.trim() : "";
    const descripcion = descEl ? descEl.value.trim() : "";
    const horaFinVal = horaFinEl ? horaFinEl.value.trim() : "";

    if (!servicio) {
      this.showToast("Selecciona el servicio clínico o área", "warning");
      if (servEl) servEl.focus();
      return;
    }
    if (!descripcion) {
      this.showToast("Describe el trabajo o tarea realizada", "warning");
      if (descEl) descEl.focus();
      return;
    }

    const tecnico = (tecSel && tecSel.value.trim()) || (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "Técnico EEMM";
    const fecha = (fechaEl && fechaEl.value.trim()) || this._formatLocalDateYMD(new Date());

    let estado_tarea = estEl ? estEl.value : "";
    if (!estado_tarea) {
      estado_tarea = horaFinVal ? "Completada" : "En Proceso";
    } else if (!horaFinVal && estado_tarea === "Completada") {
      estado_tarea = "En Proceso";
    } else if (horaFinVal && estado_tarea === "En Proceso") {
      estado_tarea = "Completada";
    }

    const payload = {
      tecnico,
      fecha,
      hora: (horaEl && horaEl.value.trim()) || this._getCurrentTimeHHMM(),
      hora_fin: horaFinVal || null,
      servicio,
      tipo_tarea: tipoEl ? tipoEl.value : "Mantención Correctiva / Reparación",
      equipo: eqEl ? eqEl.value.trim() : "",
      descripcion,
      estado_tarea: estado_tarea
    };

    if (btnSave) btnSave.disabled = true;

    try {
      const url = editId ? `/api/tareas-diarias/items/${editId}` : "/api/tareas-diarias/items";
      const method = editId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "No se pudo guardar la tarea");
      }

      this.currentTareaDiariaReport = data;
      this.cancelEditTareaItem(true);
      this.renderTareaDiariaActual();
      this.refreshTareasPendientesYResueltasCounters();
      this.showToast(editId ? "Tarea actualizada correctamente" : (payload.estado_tarea === "En Proceso" ? "Tarea cargada y En Proceso" : "Tarea agregada a tu jornada"), "success");
    } catch (err) {
      this.showToast(err.message || "Error al guardar tarea", "error");
    } finally {
      if (btnSave) btnSave.disabled = false;
    }
  },

  editTareaItem(itemId) {
    const rep = this.currentTareaDiariaReport;
    if (!rep || rep.estado === "FINALIZADO") return;
    const item = (rep.items || []).find(it => it.id === itemId);
    if (!item) return;

    const editIdEl = document.getElementById("td-edit-item-id");
    const horaEl = document.getElementById("td-item-hora");
    const horaFinEl = document.getElementById("td-item-hora-fin");
    const servEl = document.getElementById("td-item-servicio");
    const tipoEl = document.getElementById("td-item-tipo");
    const eqEl = document.getElementById("td-item-equipo");
    const descEl = document.getElementById("td-item-descripcion");
    const estEl = document.getElementById("td-item-estado");
    const btnCancel = document.getElementById("btn-td-cancel-edit");
    const btnSave = document.getElementById("btn-td-save-item");
    const btnText = document.getElementById("btn-td-save-item-text");
    const pill = document.getElementById("td-edit-mode-pill");
    const formCard = document.getElementById("td-form-card");

    if (editIdEl) editIdEl.value = item.id;
    if (horaEl) horaEl.value = item.hora || "";
    if (horaFinEl) horaFinEl.value = item.hora_fin || "";
    if (servEl) servEl.value = item.servicio || "";
    if (tipoEl) tipoEl.value = item.tipo_tarea || "Mantención Correctiva / Reparación";
    if (eqEl) eqEl.value = item.equipo || "";
    if (descEl) descEl.value = item.descripcion || "";
    if (estEl) estEl.value = item.estado_tarea || (item.hora_fin ? "Completada" : "En Proceso");

    if (btnCancel) btnCancel.style.display = "inline-flex";
    if (pill) pill.style.display = "inline-flex";
    if (btnText) {
      btnText.textContent = "💾 Guardar Cambios";
    } else if (btnSave) {
      btnSave.innerHTML = `💾 Guardar Cambios`;
    }
    if (formCard) {
      formCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  },

  cancelEditTareaItem(keepHoraFresh = false) {
    const form = document.getElementById("form-tarea-diaria-item");
    if (form) form.reset();
    const editIdEl = document.getElementById("td-edit-item-id");
    if (editIdEl) editIdEl.value = "";
    const horaEl = document.getElementById("td-item-hora");
    if (horaEl && keepHoraFresh) horaEl.value = this._getCurrentTimeHHMM();
    const horaFinEl = document.getElementById("td-item-hora-fin");
    if (horaFinEl) horaFinEl.value = "";
    const estEl = document.getElementById("td-item-estado");
    if (estEl) estEl.value = "En Proceso";

    const btnCancel = document.getElementById("btn-td-cancel-edit");
    const pill = document.getElementById("td-edit-mode-pill");
    const btnSave = document.getElementById("btn-td-save-item");
    const btnText = document.getElementById("btn-td-save-item-text");

    if (btnCancel) btnCancel.style.display = "none";
    if (pill) pill.style.display = "none";
    if (btnText) {
      btnText.textContent = "▶️ Cargar Tarea (En Proceso)";
    } else if (btnSave) {
      btnSave.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        <span id="btn-td-save-item-text">▶️ Cargar Tarea (En Proceso)</span>
      `;
    }
  },

  openFinalizarTareaModal(itemId) {
    let item = null;
    if (this.currentTareaDiariaReport && Array.isArray(this.currentTareaDiariaReport.items)) {
      item = this.currentTareaDiariaReport.items.find(it => it.id === itemId);
    }
    if (!item) {
      this.showToast("No se encontró la tarea seleccionada", "warning");
      return;
    }

    const modal = document.getElementById("modal-td-terminar-tarea");
    const idInput = document.getElementById("td-term-item-id");
    const servInfo = document.getElementById("td-term-info-servicio");
    const descInfo = document.getElementById("td-term-info-desc");
    const horaIniInput = document.getElementById("td-term-hora-inicio");
    const horaFinInput = document.getElementById("td-term-hora-fin");
    const estadoSelect = document.getElementById("td-term-estado");
    const notaInput = document.getElementById("td-term-nota");

    if (idInput) idInput.value = item.id;
    if (servInfo) servInfo.textContent = `${item.servicio || 'Servicio'}${item.equipo ? ` · ${item.equipo}` : ''}`;
    if (descInfo) descInfo.textContent = item.descripcion || "";
    if (horaIniInput) horaIniInput.value = item.hora || "";
    if (horaFinInput) horaFinInput.value = this._getCurrentTimeHHMM();
    if (estadoSelect) estadoSelect.value = "Completada";
    if (notaInput) notaInput.value = "";

    if (modal) {
      modal.style.display = "flex";
      modal.classList.add("active");
    }
    if (horaFinInput) {
      setTimeout(() => horaFinInput.focus(), 120);
    }
  },

  closeFinalizarTareaModal() {
    const modal = document.getElementById("modal-td-terminar-tarea");
    if (modal) {
      modal.style.display = "none";
      modal.classList.remove("active");
    }
  },

  async confirmarTerminarTarea() {
    const idInput = document.getElementById("td-term-item-id");
    const horaFinInput = document.getElementById("td-term-hora-fin");
    const horaIniInput = document.getElementById("td-term-hora-inicio");
    const estadoSelect = document.getElementById("td-term-estado");
    const notaInput = document.getElementById("td-term-nota");
    const btnSubmit = document.getElementById("btn-submit-term-tarea");

    const itemId = idInput ? idInput.value.trim() : "";
    const horaFin = horaFinInput ? horaFinInput.value.trim() : "";
    const horaIni = horaIniInput ? horaIniInput.value.trim() : "";
    const estadoFinal = estadoSelect ? estadoSelect.value : "Completada";
    const nota = notaInput ? notaInput.value.trim() : "";

    if (!itemId) {
      this.showToast("ID de tarea no válido", "error");
      return;
    }
    if (!horaFin) {
      this.showToast("Ingresa la hora de término de la tarea", "warning");
      if (horaFinInput) horaFinInput.focus();
      return;
    }

    const quien = (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "Técnico EEMM";

    if (btnSubmit) btnSubmit.disabled = true;

    try {
      const res = await fetch(`/api/tareas-diarias/items/${itemId}/terminar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hora_fin: horaFin,
          hora_inicio: horaIni || null,
          estado_tarea: estadoFinal,
          nota_resolucion: nota,
          tecnico_resuelve: quien
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "No se pudo registrar el término de la tarea");
      }

      this.closeFinalizarTareaModal();
      this.showToast("✅ Tarea finalizada y guardada como completada", "success");

      await Promise.all([
        this.loadTareaDiariaActual(),
        this.refreshTareasPendientesYResueltasCounters()
      ]);
    } catch (err) {
      this.showToast(err.message || "Error al finalizar tarea", "error");
    } finally {
      if (btnSubmit) btnSubmit.disabled = false;
    }
  },

  async deleteTareaItem(itemId) {
    if (!confirm("¿Eliminar esta tarea del borrador diario?")) return;
    try {
      const res = await fetch(`/api/tareas-diarias/items/${itemId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "No se pudo eliminar la tarea");
      this.currentTareaDiariaReport = data;
      this.cancelEditTareaItem(true);
      this.renderTareaDiariaActual();
      this.refreshTareasPendientesYResueltasCounters();
      this.showToast("Tarea eliminada del borrador", "info");
    } catch (err) {
      this.showToast(err.message || "Error al eliminar tarea", "error");
    }
  },

  async saveTareaObsGenerales() {
    const rep = this.currentTareaDiariaReport;
    if (!rep || rep.estado === "FINALIZADO") return;
    const obsEl = document.getElementById("td-obs-generales");
    const obsVal = obsEl ? obsEl.value.trim() : "";
    if (!rep.id && !obsVal) return;

    const tecSel = document.getElementById("td-active-tecnico");
    const fechaEl = document.getElementById("td-fecha-jornada");
    const tecnico = (tecSel && tecSel.value.trim()) || rep.tecnico;
    const fecha = (fechaEl && fechaEl.value.trim()) || rep.fecha;

    try {
      const res = await fetch("/api/tareas-diarias/observaciones", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tecnico, fecha, observaciones_generales: obsVal })
      });
      if (res.ok) {
        this.currentTareaDiariaReport = await res.json();
      }
    } catch (e) {
      console.warn("No se pudo guardar observación:", e);
    }
  },

  async finalizarReporteDiario() {
    const rep = this.currentTareaDiariaReport;
    const items = (rep && Array.isArray(rep.items)) ? rep.items : [];
    if (items.length === 0) {
      this.showToast("Debes agregar al menos una tarea antes de realizar el reporte diario", "warning");
      return;
    }

    if (!confirm("¿Confirmas realizar y cerrar el Reporte Diario?\n\nUna vez realizado, las tareas de esta jornada quedarán bloqueadas y ya no podrán ser editadas.")) {
      return;
    }

    const tecSel = document.getElementById("td-active-tecnico");
    const fechaEl = document.getElementById("td-fecha-jornada");
    const obsEl = document.getElementById("td-obs-generales");
    const btnFin = document.getElementById("btn-td-finalizar");

    const tecnico = (tecSel && tecSel.value.trim()) || rep.tecnico;
    const fecha = (fechaEl && fechaEl.value.trim()) || rep.fecha;
    const observaciones_generales = obsEl ? obsEl.value.trim() : "";

    if (btnFin) btnFin.disabled = true;
    try {
      const res = await fetch("/api/tareas-diarias/finalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tecnico, fecha, observaciones_generales })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "No se pudo realizar el reporte diario");

      this.currentTareaDiariaReport = data;
      this.cancelEditTareaItem(true);
      this.renderTareaDiariaActual();
      this.showToast(`¡Reporte Diario ${data.folio || ''} realizado con éxito!`, "success");

      if (data.id) {
        this.downloadTareaReportePdf(data.id, data.folio);
      }
    } catch (err) {
      this.showToast(err.message || "Error al realizar el reporte diario", "error");
    } finally {
      if (btnFin) btnFin.disabled = false;
    }
  },

  async loadHistorialTareasDiarias() {
    const tecSel = document.getElementById("td-rep-tecnico");
    const fDesde = document.getElementById("td-rep-sem-desde");
    const fHasta = document.getElementById("td-rep-sem-hasta");
    const estSel = document.getElementById("td-hist-estado");
    const qInput = document.getElementById("td-hist-q");
    const tbody = document.getElementById("td-historial-tbody");
    const kpiBar = document.getElementById("td-historial-kpi-bar");

    if (!tbody) return;
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <span class="spinner-border spinner-border-sm" style="width:16px;height:16px;border-width:2px;"></span> Cargando historial de tareas...
        </td>
      </tr>
    `;

    const params = new URLSearchParams();
    if (tecSel && tecSel.value.trim()) params.append("tecnico", tecSel.value.trim());
    if (fDesde && fDesde.value.trim()) params.append("fecha_inicio", fDesde.value.trim());
    if (fHasta && fHasta.value.trim()) params.append("fecha_fin", fHasta.value.trim());
    if (estSel && estSel.value.trim()) params.append("estado", estSel.value.trim());
    if (qInput && qInput.value.trim()) params.append("q", qInput.value.trim());
    params.append("limit", 200);

    try {
      const res = await fetch(`/api/tareas-diarias/historial?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar historial de tareas");
      const rows = await res.json();
      const reportes = Array.isArray(rows) ? rows : [];

      const totalReportes = reportes.length;
      const totalTareas = reportes.reduce((acc, r) => acc + (r.items ? r.items.length : 0), 0);
      const finalizados = reportes.filter(r => r.estado === "FINALIZADO").length;
      const servSet = new Set();
      reportes.forEach(r => (r.items || []).forEach(it => { if (it.servicio) servSet.add(it.servicio); }));

      if (kpiBar) {
        kpiBar.innerHTML = `
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Jornadas / Reportes</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #7c3aed; margin-top: 2px;">${totalReportes}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Total Tareas Ejecutadas</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: var(--primary); margin-top: 2px;">${totalTareas}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Reportes Cerrados</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #10b981; margin-top: 2px;">${finalizados} / ${totalReportes}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Áreas Intervenidas</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #0284c7; margin-top: 2px;">${servSet.size} servicios</div>
          </div>
        `;
      }

      if (totalReportes === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-tertiary);">
              <div style="font-size: 1.75rem; margin-bottom: 0.4rem;">📋</div>
              <div style="font-weight: 600; color: var(--text-secondary);">No se encontraron jornadas registradas con los filtros actuales.</div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = reportes.map(r => {
        const items = r.items || [];
        const isFin = r.estado === "FINALIZADO";
        const folio = r.folio || `BORRADOR (${r.fecha_fmt || r.fecha})`;
        const estadoBadge = isFin
          ? `<span class="badge" style="background: rgba(16, 185, 129, 0.12); color: #059669; font-weight: 700;">🔒 Finalizado</span>`
          : `<span class="badge" style="background: rgba(245, 158, 11, 0.15); color: #d97706; font-weight: 700;">📝 Borrador</span>`;

        const previewItems = items.slice(0, 4).map(it =>
          `<li><strong style="color: #7c3aed;">${this.escapeHtml(this._formatIntervaloHoras(it.hora, it.hora_fin))}</strong> [${this.escapeHtml(it.servicio)}] — ${this.escapeHtml(it.descripcion)}</li>`
        ).join("");
        const moreHtml = items.length > 4 ? `<div style="font-size: 0.72rem; color: var(--text-tertiary); margin-top: 2px;">... y ${items.length - 4} tareas más</div>` : "";

        return `
          <tr>
            <td>
              <div class="badge" style="background: rgba(124, 58, 237, 0.12); color: #7c3aed; font-weight: 700; font-family: monospace;">
                ${this.escapeHtml(folio)}
              </div>
              <div style="font-size: 0.76rem; color: var(--text-secondary); margin-top: 4px; font-weight: 600;">
                ${this.escapeHtml(r.fecha_fmt || r.fecha)}
              </div>
            </td>
            <td style="font-weight: 600; color: var(--text-primary);">
              ${this.escapeHtml(r.tecnico || "")}
            </td>
            <td>
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-secondary); margin-bottom: 3px;">
                ${items.length} tarea(s) registrada(s):
              </div>
              <ul style="margin: 0; padding-left: 1rem; font-size: 0.76rem; color: var(--text-primary); line-height: 1.35;">
                ${previewItems}
              </ul>
              ${moreHtml}
            </td>
            <td style="text-align: center;">
              ${estadoBadge}
            </td>
            <td style="text-align: center; white-space: nowrap;">
              <button type="button" class="btn btn-outline btn-xs" onclick="app.downloadTareaReportePdf(${r.id}, '${this.escapeHtml(r.folio || r.fecha)}')" title="Descargar Reporte Diario en PDF" style="padding: 4px 8px; font-weight: 600;">
                📄 PDF
              </button>
              <button type="button" class="btn btn-outline btn-xs" onclick="app.openTareaEnFormulario('${this.escapeHtml(r.tecnico)}', '${this.escapeHtml(r.fecha)}')" title="Abrir jornada en el formulario" style="padding: 4px 8px; margin-left: 3px; font-weight: 600;">
                👁️ Ver
              </button>
            </td>
          </tr>
        `;
      }).join("");
    } catch (err) {
      console.error("Error historial tareas:", err);
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 2rem; color: var(--danger, #ef4444);">
            Error al cargar el historial: ${this.escapeHtml(err.message || "Error del servidor")}
          </td>
        </tr>
      `;
    }
  },

  async openTareaEnFormulario(tecnico, fecha) {
    const canSwitchTech = this.currentUser && (this.currentUser.rol === "administrador" || this.currentUser.rol === "ingeniero");
    const tecSel = document.getElementById("td-active-tecnico");
    const fechaEl = document.getElementById("td-fecha-jornada");

    if (tecSel && canSwitchTech && tecnico) {
      tecSel.value = tecnico;
    }
    if (fechaEl && fecha) {
      fechaEl.value = fecha;
    }
    this.switchTareasDiariasSubTab("registro");
    await this.loadTareaDiariaActual();
  },

  downloadTareaDiariaActualPdf() {
    const rep = this.currentTareaDiariaReport;
    if (rep && rep.id) {
      this.downloadTareaReportePdf(rep.id, rep.folio || rep.fecha);
      return;
    }
    const tecSel = document.getElementById("td-active-tecnico");
    const fechaEl = document.getElementById("td-fecha-jornada");
    const tecnico = (tecSel && tecSel.value.trim()) || "";
    const fecha = (fechaEl && fechaEl.value.trim()) || this._formatLocalDateYMD(new Date());
    const params = new URLSearchParams({ fecha, download: "true" });
    if (tecnico) params.append("tecnico", tecnico);
    this.handlePdfDownloadOrView(`/api/tareas-diarias/pdf/diario?${params.toString()}`, `Reporte_Diario_Tareas_${fecha}.pdf`);
  },

  downloadTareaReportePdf(reporteId, folio) {
    const clean = (folio || `TD_${reporteId}`).replace(/[^A-Za-z0-9_-]+/g, "_");
    this.handlePdfDownloadOrView(`/api/tareas-diarias/reportes/${reporteId}/pdf?download=true`, `Reporte_Diario_${clean}.pdf`);
  },

  exportTareaDiarioPorTecnicoPdf() {
    const tecSel = document.getElementById("td-rep-tecnico");
    const fEl = document.getElementById("td-rep-diario-fecha");
    const tecnico = tecSel ? tecSel.value.trim() : "";
    const fecha = (fEl && fEl.value.trim()) || this._formatLocalDateYMD(new Date());

    const params = new URLSearchParams({ fecha, download: "true" });
    if (tecnico) params.append("tecnico", tecnico);
    const tecSlug = tecnico ? `_${tecnico.replace(/[^A-Za-z0-9_-]+/g, "_")}` : "_Todos";
    this.handlePdfDownloadOrView(`/api/tareas-diarias/pdf/diario?${params.toString()}`, `Reporte_Diario_Tareas${tecSlug}_${fecha}.pdf`);
  },

  exportTareaSemanalPorTecnicoPdf() {
    const tecSel = document.getElementById("td-rep-tecnico");
    const fDesde = document.getElementById("td-rep-sem-desde");
    const fHasta = document.getElementById("td-rep-sem-hasta");
    const tecnico = tecSel ? tecSel.value.trim() : "";
    const desde = (fDesde && fDesde.value.trim()) || this._formatLocalDateYMD(new Date());
    const hasta = (fHasta && fHasta.value.trim()) || this._formatLocalDateYMD(new Date());

    const params = new URLSearchParams({ fecha_inicio: desde, fecha_fin: hasta, download: "true" });
    if (tecnico) params.append("tecnico", tecnico);
    const tecSlug = tecnico ? `_${tecnico.replace(/[^A-Za-z0-9_-]+/g, "_")}` : "_Todos";
    this.handlePdfDownloadOrView(`/api/tareas-diarias/pdf/semanal?${params.toString()}`, `Reporte_Semanal_Tareas${tecSlug}_${desde}_${hasta}.pdf`);
  },

  async refreshTareasPendientesYResueltasCounters() {
    const todayStr = this._formatLocalDateYMD(new Date());
    const canSwitchTech = this.currentUser && (this.currentUser.rol === "administrador" || this.currentUser.rol === "ingeniero");
    const currentName = (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "";

    try {
      const pParams = new URLSearchParams({ fecha_referencia: todayStr });
      if (!canSwitchTech && currentName) pParams.append("tecnico", currentName);

      const rParams = new URLSearchParams({ limit: "200" });
      if (!canSwitchTech && currentName) rParams.append("tecnico", currentName);

      const [resPend, resRes] = await Promise.all([
        fetch(`/api/tareas-diarias/pendientes?${pParams.toString()}`),
        fetch(`/api/tareas-diarias/resueltas?${rParams.toString()}`)
      ]);

      const pendientes = resPend.ok ? await resPend.json() : [];
      const resueltas = resRes.ok ? await resRes.json() : [];

      const pendBadge = document.getElementById("td-pendientes-badge");
      if (pendBadge) {
        pendBadge.textContent = pendientes.length;
        pendBadge.style.background = pendientes.length > 0 ? "rgba(245, 158, 11, 0.25)" : "var(--bg-subtle)";
        pendBadge.style.color = pendientes.length > 0 ? "#d97706" : "var(--text-tertiary)";
      }

      const resBadge = document.getElementById("td-resueltas-badge");
      if (resBadge) {
        resBadge.textContent = resueltas.length;
      }

      const alertBanner = document.getElementById("td-alert-pendientes-hoy");
      const alertTxt = document.getElementById("td-alert-pendientes-texto");
      if (alertBanner && alertTxt) {
        if (pendientes.length > 0) {
          alertBanner.style.display = "flex";
          alertTxt.textContent = `Tienes ${pendientes.length} tarea(s) pendiente(s) o en proceso por resolver.`;
        } else {
          alertBanner.style.display = "none";
        }
      }
    } catch (e) {
      console.warn("No se pudieron actualizar contadores de pendientes/resueltas:", e);
    }
  },

  async loadTareasPendientes() {
    const cont = document.getElementById("td-pendientes-list-container");
    const tecSel = document.getElementById("td-pend-tecnico");
    if (!cont) return;

    cont.innerHTML = `
      <div style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
        <span class="spinner-border spinner-border-sm" style="width:16px;height:16px;border-width:2px;"></span> Buscando tareas pendientes...
      </div>
    `;

    const todayStr = this._formatLocalDateYMD(new Date());
    const params = new URLSearchParams({ fecha_referencia: todayStr });
    if (tecSel && tecSel.value.trim()) params.append("tecnico", tecSel.value.trim());

    try {
      const res = await fetch(`/api/tareas-diarias/pendientes?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar tareas pendientes");
      const rows = await res.json();
      const pendientes = Array.isArray(rows) ? rows : [];

      if (pendientes.length === 0) {
        cont.innerHTML = `
          <div style="text-align: center; padding: 2.5rem 1rem; border: 1px dashed var(--border); border-radius: var(--radius-md); color: var(--text-tertiary);">
            <div style="font-size: 1.85rem; margin-bottom: 0.4rem;">🎉</div>
            <div style="font-weight: 700; color: var(--text-secondary);">¡Sin tareas pendientes!</div>
            <div style="font-size: 0.78rem; margin-top: 4px;">Todas las labores de hoy y jornadas pasadas se encuentran resueltas y completadas.</div>
          </div>
        `;
        return;
      }

      cont.innerHTML = pendientes.map(it => {
        const isProc = (it.estado_tarea || "").toLowerCase().includes("proceso");
        const estBg = isProc ? "rgba(245, 158, 11, 0.14); color: #d97706;" : "rgba(239, 68, 68, 0.12); color: #dc2626;";
        const esHoy = (it.fecha || "").slice(0, 10) === todayStr;

        return `
          <div style="background: var(--bg-subtle); border: 1px solid rgba(217, 119, 6, 0.35); border-left: 4px solid #d97706; border-radius: var(--radius-md); padding: 0.9rem 1rem; margin-bottom: 0.75rem;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; flex-wrap: wrap;">
              <div style="flex: 1; min-width: 240px;">
                <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.4rem;">
                  <span class="badge" style="background: rgba(124, 58, 237, 0.12); color: #7c3aed; font-weight: 700;">
                    📅 ${this.escapeHtml(it.fecha_fmt || it.fecha)}${esHoy ? " (Hoy)" : ""} · ${this.escapeHtml(this._formatIntervaloHoras(it.hora, it.hora_fin))}
                  </span>
                  <span class="badge" style="background: rgba(14, 165, 233, 0.12); color: #0284c7; font-weight: 700;">
                    ${this.escapeHtml(it.servicio || "")}
                  </span>
                  <span class="badge" style="${estBg} font-weight: 700;">
                    ${this.escapeHtml(it.estado_tarea || "Pendiente")}
                  </span>
                  <span style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary);">
                    👤 ${this.escapeHtml(it.tecnico || "")}
                  </span>
                </div>
                ${it.equipo ? `<div style="font-size: 0.78rem; color: var(--text-secondary); margin-bottom: 0.25rem;"><strong>Equipo / Ref.:</strong> ${this.escapeHtml(it.equipo)}</div>` : ""}
                <div style="font-size: 0.86rem; color: var(--text-primary); line-height: 1.45; white-space: pre-wrap;">${this.escapeHtml(it.descripcion || "")}</div>
                <div style="font-size: 0.72rem; color: var(--text-tertiary); margin-top: 3px;">${this.escapeHtml(it.tipo_tarea || "")}</div>
              </div>
            </div>

            <!-- Barra de resolución rápida -->
            <div style="margin-top: 0.75rem; padding-top: 0.65rem; border-top: 1px dashed var(--border); display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
              <input type="text" id="td-resolve-note-${it.id}" class="form-control" placeholder="Nota de solución aplicada (opcional)..." style="flex: 1; min-width: 190px; height: 34px; font-size: 0.8rem;">
              <button type="button" class="btn btn-sm" onclick="app.resolverTareaPendiente(${it.id})" style="height: 34px; background: #10b981; border-color: #10b981; color: white; font-weight: 600; display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap;">
                ✅ Marcar como Resuelta
              </button>
            </div>
          </div>
        `;
      }).join("");
    } catch (err) {
      console.error("Error cargando tareas pendientes:", err);
      cont.innerHTML = `<div style="color: var(--danger, #ef4444); padding: 1.5rem; text-align: center;">No se pudieron cargar las tareas pendientes: ${this.escapeHtml(err.message)}</div>`;
    }
  },

  async resolverTareaPendiente(itemId) {
    const noteEl = document.getElementById(`td-resolve-note-${itemId}`);
    const nota = noteEl ? noteEl.value.trim() : "";
    const quien = (this.currentUser && (this.currentUser.tecnico || this.currentUser.nombre)) || "Técnico EEMM";
    const todayStr = this._formatLocalDateYMD(new Date());

    try {
      const res = await fetch(`/api/tareas-diarias/items/${itemId}/resolver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tecnico_resuelve: quien,
          nota_resolucion: nota,
          registrar_en_jornada_fecha: todayStr
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "No se pudo marcar como resuelta");

      this.showToast(
        data.added_to_today
          ? "✅ Tarea resuelta y registrada en tu jornada de hoy"
          : "✅ Tarea marcada como resuelta y movida a Tareas Resueltas",
        "success"
      );

      await Promise.all([
        this.loadTareasPendientes(),
        this.loadTareaDiariaActual(),
        this.refreshTareasPendientesYResueltasCounters()
      ]);
    } catch (err) {
      this.showToast(err.message || "Error al resolver tarea", "error");
    }
  },

  async loadTareasResueltas() {
    const tecSel = document.getElementById("td-res-tecnico");
    const fDesde = document.getElementById("td-res-desde");
    const fHasta = document.getElementById("td-res-hasta");
    const qEl = document.getElementById("td-res-q");
    const kpiBar = document.getElementById("td-resueltas-kpi-bar");
    const tbody = document.getElementById("td-resueltas-tbody");
    if (!tbody) return;

    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <span class="spinner-border spinner-border-sm" style="width:16px;height:16px;border-width:2px;"></span> Cargando tareas resueltas...
        </td>
      </tr>
    `;

    const params = new URLSearchParams({ limit: "200" });
    if (tecSel && tecSel.value.trim()) params.append("tecnico", tecSel.value.trim());
    if (fDesde && fDesde.value.trim()) params.append("fecha_inicio", fDesde.value.trim());
    if (fHasta && fHasta.value.trim()) params.append("fecha_fin", fHasta.value.trim());
    if (qEl && qEl.value.trim()) params.append("q", qEl.value.trim());

    try {
      const res = await fetch(`/api/tareas-diarias/resueltas?${params.toString()}`);
      if (!res.ok) throw new Error("Error al consultar tareas resueltas");
      const rows = await res.json();
      const resueltas = Array.isArray(rows) ? rows : [];

      const servSet = new Set(resueltas.map(r => r.servicio).filter(Boolean));
      const tecSet = new Set(resueltas.map(r => r.resuelta_por || r.tecnico).filter(Boolean));

      if (kpiBar) {
        kpiBar.innerHTML = `
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Tareas Resueltas</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #10b981; margin-top: 2px;">${resueltas.length}</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Servicios Atendidos</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #0284c7; margin-top: 2px;">${servSet.size} áreas</div>
          </div>
          <div style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.75rem 1rem;">
            <div style="font-size: 0.7rem; color: var(--text-tertiary); text-transform: uppercase; font-weight: 700;">Técnicos Participantes</div>
            <div style="font-size: 1.35rem; font-weight: 800; color: #7c3aed; margin-top: 2px;">${tecSet.size}</div>
          </div>
        `;
      }

      if (resueltas.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-tertiary);">
              <div style="font-size: 1.75rem; margin-bottom: 0.4rem;">✅</div>
              <div style="font-weight: 600; color: var(--text-secondary);">No hay tareas resueltas con los filtros seleccionados.</div>
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = resueltas.map(it => {
        const notaHtml = it.nota_resolucion
          ? `<div style="font-size: 0.75rem; color: #059669; margin-top: 3px; font-weight: 600;">💡 Resolución: ${this.escapeHtml(it.nota_resolucion)}</div>`
          : "";
        const cierreTxt = it.fecha_resolucion_fmt
          ? `<div style="font-size: 0.72rem; color: #059669; margin-top: 2px;">Resuelta: ${this.escapeHtml(it.fecha_resolucion_fmt)}</div>`
          : "";
        const resueltaPorTxt = (it.resuelta_por && it.resuelta_por !== it.tecnico)
          ? `<div style="font-size: 0.72rem; color: #059669; margin-top: 2px;">Resuelta por: ${this.escapeHtml(it.resuelta_por)}</div>`
          : "";

        return `
          <tr>
            <td style="white-space: nowrap;">
              <div style="font-weight: 700; font-size: 0.78rem; color: var(--text-primary);">
                ${this.escapeHtml(it.fecha_fmt || it.fecha)}
              </div>
              <div style="font-size: 0.72rem; color: var(--text-tertiary);">${this.escapeHtml(this._formatIntervaloHoras(it.hora, it.hora_fin))}</div>
              ${cierreTxt}
            </td>
            <td>
              <span class="badge" style="background: rgba(14, 165, 233, 0.12); color: #0284c7; font-weight: 700;">
                ${this.escapeHtml(it.servicio || "")}
              </span>
              ${it.equipo ? `<div style="font-size: 0.74rem; color: var(--text-secondary); margin-top: 3px; font-weight: 600;">${this.escapeHtml(it.equipo)}</div>` : ""}
            </td>
            <td>
              <div style="font-size: 0.72rem; font-weight: 700; color: var(--text-tertiary);">${this.escapeHtml(it.tipo_tarea || "")}</div>
              <div style="font-size: 0.82rem; color: var(--text-primary); line-height: 1.4;">${this.escapeHtml(it.descripcion || "")}</div>
              ${notaHtml}
            </td>
            <td>
              <div style="font-weight: 600; font-size: 0.8rem; color: var(--text-primary);">${this.escapeHtml(it.tecnico || "")}</div>
              ${resueltaPorTxt}
            </td>
          </tr>
        `;
      }).join("");
    } catch (err) {
      console.error("Error cargando tareas resueltas:", err);
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1.5rem; color:var(--danger, #ef4444);">Error: ${this.escapeHtml(err.message)}</td></tr>`;
    }
  },

  /* ==========================================================================
     TOAST NOTIFICATIONS
     ========================================================================== */
  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(100%)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  /* ==========================================================================
     SISTEMA DE AUTO-ACTUALIZACIÓN DE LA APLICACIÓN (IN-APP UPDATER)
     ========================================================================== */
  currentAppVersion: "1.12.12",
  pendingUpdateInfo: null,
  updateDownloading: false,

  isVersionNewer(latestStr, currentStr) {
    if (!latestStr || !currentStr) return false;
    const cleanL = latestStr.replace(/^v/i, "").trim().split(".").map(n => parseInt(n, 10) || 0);
    const cleanC = currentStr.replace(/^v/i, "").trim().split(".").map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(cleanL.length, cleanC.length); i++) {
      const l = cleanL[i] || 0;
      const c = cleanC[i] || 0;
      if (l > c) return true;
      if (l < c) return false;
    }
    return false;
  },

  async checkForUpdates(isSilent = false) {
    try {
      if (!isSilent) {
        this.showToast("Buscando actualizaciones disponibles...", "info");
      }

      let updateData = null;

      // 1. Intentar consultar endpoint local del servidor EEMM
      try {
        const resp = await fetch("/api/app-version", { cache: "no-store" });
        if (resp.ok) {
          const json = await resp.json();
          if (json && json.version_name) {
            updateData = {
              version: json.version_name,
              downloadUrl: json.download_url || json.latest_url,
              notes: json.notes || "Actualización disponible con nuevas funciones y optimizaciones.",
              tag: json.release_tag || ("v" + json.version_name)
            };
          }
        }
      } catch (e) {
        console.warn("[Updater] No se pudo conectar a /api/app-version, intentando GitHub API...", e);
      }

      // 2. Si no hay respuesta o para mayor certeza, verificar GitHub Releases API directamente
      if (!updateData || !this.isVersionNewer(updateData.version, this.currentAppVersion)) {
        try {
          const ghResp = await fetch("https://api.github.com/repos/Patrox43-debug/EEMMa/releases/latest", {
            cache: "no-store"
          });
          if (ghResp.ok) {
            const ghJson = await ghResp.json();
            const ghTag = (ghJson.tag_name || "").replace(/^v/i, "");
            let apkUrl = "";
            if (ghJson.assets && Array.isArray(ghJson.assets)) {
              const apkAsset = ghJson.assets.find(a => a.name === "EEMM.apk" || a.name.endsWith(".apk"));
              if (apkAsset) {
                apkUrl = apkAsset.browser_download_url;
              }
            }
            if (!apkUrl) {
              apkUrl = `https://github.com/Patrox43-debug/EEMMa/releases/download/${ghJson.tag_name || 'latest'}/EEMM.apk`;
            }

            if (ghTag && (!updateData || this.isVersionNewer(ghTag, updateData.version))) {
              updateData = {
                version: ghTag,
                downloadUrl: apkUrl,
                notes: ghJson.body || "Actualización disponible en GitHub Releases.",
                tag: ghJson.tag_name
              };
            }
          }
        } catch (ghErr) {
          console.warn("[Updater] Error al consultar GitHub Releases:", ghErr);
        }
      }

      if (!updateData) {
        if (!isSilent) {
          this.showToast("No se pudo comprobar la versión en este momento.", "warning");
        }
        return;
      }

      // Comparar con la versión actual instalada
      const isNewer = this.isVersionNewer(updateData.version, this.currentAppVersion);

      if (isNewer) {
        this.pendingUpdateInfo = updateData;
        this.showUpdateBanner(updateData);
        if (!isSilent) {
          this.showUpdateModal(updateData);
        }
      } else {
        if (!isSilent) {
          this.showToast(`Tu aplicación está al día en la versión más reciente (v${this.currentAppVersion}).`, "success");
        }
      }
    } catch (err) {
      console.error("[Updater] Error general comprobando actualizaciones:", err);
      if (!isSilent) {
        this.showToast("Error al buscar actualizaciones.", "error");
      }
    }
  },

  showUpdateBanner(data) {
    const bar = document.getElementById("update-notification-bar");
    const verEl = document.getElementById("update-bar-version");
    if (bar && verEl) {
      verEl.textContent = `v${data.version}`;
      bar.style.display = "flex";
    }
  },

  showPendingUpdateModal() {
    if (this.pendingUpdateInfo) {
      this.showUpdateModal(this.pendingUpdateInfo);
    } else {
      this.checkForUpdates(false);
    }
  },

  showUpdateModal(data) {
    this.pendingUpdateInfo = data;
    const modal = document.getElementById("modal-app-update");
    const curVerEl = document.getElementById("update-current-version");
    const newVerEl = document.getElementById("update-new-version");
    const notesEl = document.getElementById("update-modal-notes");
    const progCont = document.getElementById("update-progress-container");
    const progBar = document.getElementById("update-progress-bar");
    const progPct = document.getElementById("update-progress-pct");
    const btnConfirm = document.getElementById("btn-update-confirm");
    const btnConfirmText = document.getElementById("btn-update-confirm-text");
    const btnCancel = document.getElementById("btn-update-cancel");

    if (curVerEl) curVerEl.textContent = `v${this.currentAppVersion}`;
    if (newVerEl) newVerEl.textContent = `v${data.version}`;
    if (notesEl) {
      notesEl.textContent = data.notes || "Se han incluido mejoras de estabilidad y nuevas funciones.";
    }

    if (progCont) progCont.style.display = "none";
    if (progBar) progBar.style.width = "0%";
    if (progPct) progPct.textContent = "0%";
    if (btnConfirm) btnConfirm.disabled = false;
    if (btnConfirmText) btnConfirmText.textContent = "Actualizar Ahora";
    if (btnCancel) btnCancel.style.display = "inline-block";

    this.updateDownloading = false;
    modal.classList.add("active");
  },

  closeUpdateModal() {
    if (this.updateDownloading) {
      this.showToast("Descargando actualización en segundo plano...", "info");
    }
    const modal = document.getElementById("modal-app-update");
    if (modal) modal.classList.remove("active");
  },

  confirmAppUpdate() {
    if (!this.pendingUpdateInfo || !this.pendingUpdateInfo.downloadUrl) {
      this.showToast("No se encontró enlace de descarga.", "error");
      return;
    }

    const downloadUrl = this.pendingUpdateInfo.downloadUrl;
    const progCont = document.getElementById("update-progress-container");
    const progBar = document.getElementById("update-progress-bar");
    const progPct = document.getElementById("update-progress-pct");
    const progLbl = document.getElementById("update-progress-label");
    const btnConfirm = document.getElementById("btn-update-confirm");
    const btnConfirmText = document.getElementById("btn-update-confirm-text");
    const btnCancel = document.getElementById("btn-update-cancel");

    // Mostrar progreso de descarga en la UI
    this.updateDownloading = true;
    if (progCont) progCont.style.display = "block";
    if (progBar) progBar.style.width = "5%";
    if (progPct) progPct.textContent = "5%";
    if (progLbl) progLbl.textContent = "Iniciando descarga de actualización...";
    if (btnConfirm) btnConfirm.disabled = true;
    if (btnConfirmText) btnConfirmText.textContent = "Descargando...";
    if (btnCancel) btnCancel.style.display = "none";

    // Si estamos en la APK Android nativa con el actualizador integrado
    if (window.AndroidBridge && typeof window.AndroidBridge.startAppUpdate === "function") {
      window.AndroidBridge.startAppUpdate(downloadUrl);
    } else {
      // Fallback para versiones previas (v1.7.0 / v1.6.1) o navegador web móvil:
      // Redirigir URL directamente para que el Download Manager o navegador comience la descarga
      this.showToast("Descargando actualización APK (versión " + this.pendingUpdateInfo.version + ")...", "info");
      window.location.href = downloadUrl;
      setTimeout(() => {
        this.closeUpdateModal();
      }, 1500);
    }
  },

  // Callbacks llamados desde AndroidBridge vía evaluateJavascript
  onUpdateDownloadProgress(percent, message) {
    const progCont = document.getElementById("update-progress-container");
    const progBar = document.getElementById("update-progress-bar");
    const progPct = document.getElementById("update-progress-pct");
    const progLbl = document.getElementById("update-progress-label");

    if (progCont) progCont.style.display = "block";
    if (progBar) progBar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    if (progPct) progPct.textContent = `${percent}%`;
    if (progLbl && message) progLbl.textContent = message;

    if (percent >= 100) {
      if (progLbl) progLbl.textContent = "¡Descarga finalizada! Abriendo instalador...";
      const btnConfirmText = document.getElementById("btn-update-confirm-text");
      if (btnConfirmText) btnConfirmText.textContent = "Instalando...";
    }
  },

  onUpdateDownloadError(errorMsg) {
    this.updateDownloading = false;
    const progCont = document.getElementById("update-progress-container");
    const btnConfirm = document.getElementById("btn-update-confirm");
    const btnConfirmText = document.getElementById("btn-update-confirm-text");
    const btnCancel = document.getElementById("btn-update-cancel");

    if (progCont) progCont.style.display = "none";
    if (btnConfirm) btnConfirm.disabled = false;
    if (btnConfirmText) btnConfirmText.textContent = "Reintentar";
    if (btnCancel) btnCancel.style.display = "inline-block";

    this.showToast("Error al descargar actualización: " + errorMsg, "error");
  }
};

window.app = app;

// Arrancar cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  app.init();
});
