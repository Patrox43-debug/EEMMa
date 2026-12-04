"""
Backend API para la aplicación EEMM (Gestión de Equipos Médicos).
Construido con FastAPI y SQLite local.
"""

from __future__ import annotations
import os
import re
import io
import uuid
import base64
import sqlite3
import shutil
import tempfile
from datetime import datetime
from typing import Optional, List, Dict, Any
from PIL import Image, ImageOps

from fastapi import FastAPI, HTTPException, Query, Body, Response, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.background import BackgroundTask
import csv
import json
from pydantic import BaseModel

from pdf_generator import (
    generate_chequeo_pdf, generate_servicio_pdf, generate_entregas_pdf,
    generate_entrega_accesorio_pdf,
    generate_entrega_equipo_pdf, generate_entregas_equipos_consolidado_pdf,
    generate_tareas_diarias_pdf, generate_tareas_semanal_pdf
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.getenv("DB_PATH", os.path.join(BASE_DIR, "eemm.db"))
STATIC_DIR = os.path.join(BASE_DIR, "static")
UPLOADS_DIR = os.getenv("UPLOADS_DIR", os.path.join(BASE_DIR, "uploads"))

os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(UPLOADS_DIR, exist_ok=True)
if os.path.dirname(DB_PATH):
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

# Catálogo Oficial de 50 Servicios Clínicos y Unidades Hospitalarias
SERVICIOS_CLINICOS_OFICIALES = [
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
]

# Si se usa un volumen persistente y aún no existe la base de datos, copiar la base inicial completa
default_db = os.path.join(BASE_DIR, "eemm.db")
if os.path.abspath(DB_PATH) != os.path.abspath(default_db) and not os.path.exists(DB_PATH) and os.path.exists(default_db):
    try:
        import shutil
        shutil.copy2(default_db, DB_PATH)
        print(f"[INFO] Base de datos pre-cargada copiada exitosamente a {DB_PATH}")
    except Exception as e:
        print(f"[WARN] No se pudo copiar la base inicial a {DB_PATH}: {e}")

app = FastAPI(title="EEMM - Gestión de Equipos Médicos", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _ensure_entregas_equipos_table(cursor):
    """Asegura la tabla e índices de entregas_equipos incluyendo columnas serie, items_json, tipo_acta, estado_equipo y ubicacion."""
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS entregas_equipos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE,
        tipo_acta TEXT NOT NULL DEFAULT 'ENTREGA',
        nombre_equipo TEXT NOT NULL,
        marca TEXT,
        modelo TEXT,
        serie TEXT,
        inventario TEXT NOT NULL,
        servicio TEXT NOT NULL,
        ubicacion TEXT,
        estado_equipo TEXT DEFAULT 'Operativo',
        nombre_receptor TEXT NOT NULL,
        usuario_entrega TEXT NOT NULL,
        firma_data TEXT,
        observaciones TEXT,
        items_json TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)
    for col_stmt in [
        "ALTER TABLE entregas_equipos ADD COLUMN serie TEXT;",
        "ALTER TABLE entregas_equipos ADD COLUMN items_json TEXT;",
        "ALTER TABLE entregas_equipos ADD COLUMN tipo_acta TEXT DEFAULT 'ENTREGA';",
        "ALTER TABLE entregas_equipos ADD COLUMN estado_equipo TEXT DEFAULT 'Operativo';",
        "ALTER TABLE entregas_equipos ADD COLUMN ubicacion TEXT;"
    ]:
        try:
            cursor.execute(col_stmt)
        except Exception:
            pass
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_eq_fecha ON entregas_equipos(fecha);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_eq_servicio ON entregas_equipos(servicio);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_eq_inventario ON entregas_equipos(inventario);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_eq_tipo ON entregas_equipos(tipo_acta);")


def _ensure_equipo_historial_table(cursor):
    """Asegura la tabla equipo_historial para trazabilidad de estados, ubicaciones y actas."""
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS equipo_historial (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_equipo INTEGER,
        folio_documento TEXT,
        tipo_evento TEXT NOT NULL,
        estado_anterior TEXT,
        estado_nuevo TEXT,
        ubicacion_anterior TEXT,
        ubicacion_nueva TEXT,
        servicio TEXT,
        usuario TEXT,
        detalle TEXT,
        referencia_tipo TEXT,
        referencia_id INTEGER,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_eq_hist_id_eq ON equipo_historial(id_equipo);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_eq_hist_folio ON equipo_historial(folio_documento);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_eq_hist_ref ON equipo_historial(referencia_tipo, referencia_id);")


def _ensure_tareas_tables(cursor):
    """Asegura la existencia de tablas e índices para Tareas Diarias por Técnico."""
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tareas_diarias_reportes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE,
        tecnico TEXT NOT NULL,
        fecha DATE NOT NULL,
        estado TEXT NOT NULL DEFAULT 'BORRADOR',
        observaciones_generales TEXT,
        fecha_cierre DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(tecnico, fecha)
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_td_rep_tecnico ON tareas_diarias_reportes(tecnico);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_td_rep_fecha ON tareas_diarias_reportes(fecha);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_td_rep_estado ON tareas_diarias_reportes(estado);")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS tareas_diarias_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reporte_id INTEGER NOT NULL,
        hora TEXT,
        servicio TEXT NOT NULL,
        tipo_tarea TEXT NOT NULL DEFAULT 'Mantención Correctiva',
        equipo TEXT,
        descripcion TEXT NOT NULL,
        estado_tarea TEXT NOT NULL DEFAULT 'Completada',
        fecha_resolucion DATETIME,
        resuelta_por TEXT,
        nota_resolucion TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (reporte_id) REFERENCES tareas_diarias_reportes(id) ON DELETE CASCADE
    );
    """)
    for col_stmt in [
        "ALTER TABLE tareas_diarias_items ADD COLUMN fecha_resolucion DATETIME;",
        "ALTER TABLE tareas_diarias_items ADD COLUMN resuelta_por TEXT;",
        "ALTER TABLE tareas_diarias_items ADD COLUMN nota_resolucion TEXT;",
        "ALTER TABLE tareas_diarias_items ADD COLUMN hora_fin TEXT;"
    ]:
        try:
            cursor.execute(col_stmt)
        except Exception:
            pass
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_td_items_rep ON tareas_diarias_items(reporte_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_td_items_est ON tareas_diarias_items(estado_tarea);")


def ensure_db_initialized():
    """Asegura la creación de tablas e inicializa datos maestros si la base de datos está vacía."""
    try:
        conn = get_db()
        cursor = conn.cursor()

        # 1. Tabla perfiles
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS perfiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            rut TEXT UNIQUE,
            correo TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            funcion TEXT NOT NULL,
            tecnico TEXT NOT NULL,
            rol TEXT NOT NULL DEFAULT 'tecnico',
            firma TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        try:
            cursor.execute("ALTER TABLE perfiles ADD COLUMN firma TEXT;")
        except Exception:
            pass

        # 2. Tabla equipos
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS equipos (
            id_equipo INTEGER PRIMARY KEY AUTOINCREMENT,
            codigo_origen INTEGER,
            nombre TEXT NOT NULL,
            marca TEXT,
            modelo TEXT,
            serie TEXT,
            inventario TEXT,
            fecha_fabricacion TEXT,
            licitacion TEXT,
            orden_compra TEXT,
            proveedor TEXT,
            rut_proveedor TEXT,
            garantia TEXT,
            categoria TEXT,
            estado TEXT DEFAULT 'Operativo',
            ubicacion TEXT,
            detalles TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        for alter_stmt in [
            "ALTER TABLE equipos ADD COLUMN inventario TEXT;",
            "ALTER TABLE equipos ADD COLUMN fecha_fabricacion TEXT;",
            "ALTER TABLE equipos ADD COLUMN licitacion TEXT;",
            "ALTER TABLE equipos ADD COLUMN orden_compra TEXT;",
            "ALTER TABLE equipos ADD COLUMN proveedor TEXT;",
            "ALTER TABLE equipos ADD COLUMN rut_proveedor TEXT;",
            "ALTER TABLE equipos ADD COLUMN garantia TEXT;"
        ]:
            try:
                cursor.execute(alter_stmt)
            except Exception:
                pass
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_equipos_nombre ON equipos(nombre);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_equipos_serie ON equipos(serie);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_equipos_categoria ON equipos(categoria);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_equipos_inventario ON equipos(inventario);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_equipos_ubicacion ON equipos(ubicacion);")

        # 3. Tabla registros
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS registros (
            id_registro INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha DATETIME NOT NULL,
            usuario TEXT NOT NULL,
            nombre_equipo TEXT NOT NULL,
            marca TEXT,
            modelo TEXT,
            serie TEXT,
            unidad TEXT,
            categoria TEXT,
            respuestas TEXT,
            obs TEXT,
            idpdf TEXT,
            foto_1 TEXT,
            foto_2 TEXT,
            foto_3 TEXT,
            foto_4 TEXT,
            firma_data TEXT,
            firma_nombre TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_registros_fecha ON registros(fecha);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_registros_usuario ON registros(usuario);")

        try:
            cursor.execute("ALTER TABLE registros ADD COLUMN categoria TEXT;")
        except Exception:
            pass

        # 4. Tabla reparaciones
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS reparaciones (
            id_reparacion INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha DATETIME,
            usuario TEXT,
            equipo TEXT,
            marca TEXT,
            modelo TEXT,
            serie TEXT,
            destino TEXT,
            parte_reparada TEXT,
            obs TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)

        # 5. Tabla inventario
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS inventario (
            id_caja TEXT PRIMARY KEY,
            nombre_caja TEXT NOT NULL,
            cantidad INTEGER DEFAULT 0,
            seccion_id TEXT NOT NULL,
            estanteria_id TEXT NOT NULL,
            barcode TEXT,
            finicio DATETIME,
            ftermino DATETIME,
            estado TEXT DEFAULT 'OK',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_inventario_estanteria ON inventario(estanteria_id);")

        # 5.1 Tabla inventario_movimientos (Historial de salidas, descuentos y movimientos)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS inventario_movimientos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            id_caja TEXT NOT NULL,
            tipo TEXT NOT NULL DEFAULT 'DESCUENTO',
            cantidad INTEGER NOT NULL,
            razon TEXT NOT NULL,
            usuario TEXT,
            stock_anterior INTEGER,
            stock_nuevo INTEGER,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_inv_mov_caja ON inventario_movimientos(id_caja);")

        # 5.2 Tabla entregas_accesorios (Despacho a servicios clínicos con firma de recepción)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS entregas_accesorios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            folio TEXT UNIQUE,
            nombre_receptor TEXT NOT NULL,
            servicio TEXT NOT NULL,
            id_caja TEXT NOT NULL,
            nombre_accesorio TEXT NOT NULL,
            cantidad INTEGER NOT NULL,
            usuario_entrega TEXT NOT NULL,
            firma_data TEXT,
            observaciones TEXT,
            items_json TEXT,
            fecha DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_fecha ON entregas_accesorios(fecha);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_caja ON entregas_accesorios(id_caja);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_entregas_servicio ON entregas_accesorios(servicio);")

        try:
            cursor.execute("ALTER TABLE entregas_accesorios ADD COLUMN items_json TEXT;")
        except Exception:
            pass

        # 5.3 Tabla entregas_equipos (Actas de entrega y retiro formal de equipos médicos)
        _ensure_entregas_equipos_table(cursor)

        # 5.4 Tabla equipo_historial (Trazabilidad de cambios de estado, ubicación y actas)
        _ensure_equipo_historial_table(cursor)

        # 6. Tabla unidades
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS unidades (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL UNIQUE
        );
        """)

        # 7. Tabla revisiones_servicio (Chequeos consolidados por servicio clínico)
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS revisiones_servicio (
            id_revision INTEGER PRIMARY KEY AUTOINCREMENT,
            folio TEXT UNIQUE NOT NULL,
            unidad TEXT NOT NULL,
            fecha DATETIME NOT NULL,
            usuario TEXT NOT NULL,
            supervisor TEXT,
            obs_general TEXT,
            total_equipos INTEGER DEFAULT 0,
            resumen_estados TEXT,
            equipos_json TEXT,
            firma_data TEXT,
            firma_nombre TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_rev_servicio_unidad ON revisiones_servicio(unidad);")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_rev_servicio_fecha ON revisiones_servicio(fecha);")

        # 8. Tablas Tareas Diarias por Técnico
        _ensure_tareas_tables(cursor)

        # Sembrar usuarios por defecto si está vacía
        cursor.execute("SELECT COUNT(*) FROM perfiles")
        if cursor.fetchone()[0] == 0:
            usuarios_iniciales = [
                ("Administrador General", "20.967.660-5", "admin@eemm.cl", "4277", "Jefe de Servicio", "Administrador del Sistema", "administrador"),
                ("Patricio Bustamante", "18.123.456-7", "patriciobustamante.ec@gmail.com", "1234", "Tecnico EEMM", "Patricio Bustamante", "tecnico"),
                ("Martin Peralta", "17.234.567-8", "martin.peralta@gmail.com", "1234", "Tecnico EEMM", "Martin Peralta", "tecnico"),
                ("Luis Vallejos", "16.345.678-9", "equiposmedicos1.@gmail.com", "1234", "Tecnico EEMM", "Luis Vallejos", "tecnico"),
                ("Jorge Ambrosetti", "15.456.789-0", "jambrosettic@gmail.com", "1234", "Tecnico EEMM", "Jorge Ambrosetti", "tecnico"),
                ("Esteban", "22.222.222-2", "esteban@eemm.cl", "1234", "Ingeniero Clinico", "Esteban", "ingeniero")
            ]
            cursor.executemany("""
                INSERT OR IGNORE INTO perfiles (nombre, rut, correo, password, funcion, tecnico, rol)
                VALUES (?, ?, ?, ?, ?, ?, ?);
            """, usuarios_iniciales)

        # Sembrar y sincronizar catálogo oficial de 50 servicios clínicos
        placeholders = ",".join(["?"] * len(SERVICIOS_CLINICOS_OFICIALES))
        cursor.execute(f"DELETE FROM unidades WHERE nombre NOT IN ({placeholders})", SERVICIOS_CLINICOS_OFICIALES)
        cursor.executemany("INSERT OR IGNORE INTO unidades (nombre) VALUES (?);", [(u,) for u in SERVICIOS_CLINICOS_OFICIALES])

        # Sembrar equipos si está vacía y existe CSV
        cursor.execute("SELECT COUNT(*) FROM equipos")
        if cursor.fetchone()[0] == 0:
            equipos_csv = os.path.join(BASE_DIR, "csv", "equipos.csv")
            if os.path.exists(equipos_csv):
                with open(equipos_csv, mode="r", encoding="utf-8-sig") as f:
                    reader = csv.DictReader(f)
                    batch = []
                    for row in reader:
                        cod = row.get("codigo_origen")
                        cod_int = int(cod) if cod and cod.isdigit() else None
                        batch.append((
                            cod_int,
                            row.get("nombre", "SIN NOMBRE") or "SIN NOMBRE",
                            row.get("marca", "") or None,
                            row.get("modelo", "") or None,
                            row.get("serie", "") or None,
                            row.get("categoria", "") or None,
                            row.get("estado", "Operativo") or "Operativo",
                            row.get("ubicacion", "") or None,
                            row.get("detalles", "") or None
                        ))
                    cursor.executemany("""
                        INSERT INTO equipos (codigo_origen, nombre, marca, modelo, serie, categoria, estado, ubicacion, detalles)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """, batch)

        # Sembrar inventario si está vacía y existe CSV
        cursor.execute("SELECT COUNT(*) FROM inventario")
        if cursor.fetchone()[0] == 0:
            inv_csv = os.path.join(BASE_DIR, "csv", "inventario.csv")
            if os.path.exists(inv_csv):
                with open(inv_csv, mode="r", encoding="utf-8-sig") as f:
                    reader = csv.DictReader(f)
                    batch = []
                    for row in reader:
                        cant = row.get("cantidad", "0")
                        cant_int = int(cant) if cant and cant.isdigit() else 0
                        batch.append((
                            row.get("id_caja"),
                            row.get("nombre_caja", "Caja"),
                            cant_int,
                            row.get("seccion_id", ""),
                            row.get("estanteria_id", ""),
                            row.get("barcode", ""),
                            row.get("finicio") or None,
                            row.get("ftermino") or None,
                            row.get("estado", "OK") or "OK"
                        ))
                    cursor.executemany("""
                        INSERT OR REPLACE INTO inventario (id_caja, nombre_caja, cantidad, seccion_id, estanteria_id, barcode, finicio, ftermino, estado)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """, batch)

        # Corrección de ortografía en registros existentes (e.g. geringa -> jeringa)
        try:
            cursor.execute("""
                UPDATE entregas_equipos
                SET nombre_equipo = REPLACE(REPLACE(nombre_equipo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
                    items_json = REPLACE(REPLACE(items_json, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
                WHERE nombre_equipo LIKE '%geringa%' OR items_json LIKE '%geringa%'
            """)
            cursor.execute("""
                UPDATE equipos
                SET nombre = REPLACE(REPLACE(nombre, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
                    modelo = REPLACE(REPLACE(modelo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
                    detalles = REPLACE(REPLACE(detalles, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
                WHERE nombre LIKE '%geringa%' OR modelo LIKE '%geringa%' OR detalles LIKE '%geringa%'
            """)
            cursor.execute("""
                UPDATE registros
                SET nombre_equipo = REPLACE(REPLACE(nombre_equipo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
                WHERE nombre_equipo LIKE '%geringa%'
            """)
            cursor.execute("""
                UPDATE reparaciones
                SET equipo = REPLACE(REPLACE(equipo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
                WHERE equipo LIKE '%geringa%'
            """)
            cursor.execute("""
                UPDATE tareas_diarias_items
                SET equipo = REPLACE(REPLACE(equipo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
                    descripcion = REPLACE(REPLACE(descripcion, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
                WHERE equipo LIKE '%geringa%' OR descripcion LIKE '%geringa%'
            """)
        except Exception as e:
            print(f"[WARN] Error en corrección de ortografía (geringa -> jeringa): {e}")

        conn.commit()
        conn.close()
    except Exception as e:
        print(f"[WARN] Error en ensure_db_initialized: {e}")

# Ejecutar inicialización garantizada de base de datos
ensure_db_initialized()

@app.get("/api/health")
def health_check():
    """Endpoint de salud para Coolify, Docker y balanceadores de carga."""
    return {
        "status": "healthy",
        "app": "EEMM",
        "database": os.path.exists(DB_PATH),
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/app-version")
def get_app_version():
    """
    Retorna la información de la versión más reciente del APK para auto-actualización.
    Permite a la aplicación Android detectar versiones nuevas y descargarlas directamente.
    """
    return {
        "version_name": "1.12.12",
        "version_code": 41,
        "release_tag": "v1.12.12",
        "download_url": "https://github.com/Patrox43-debug/EEMMa/releases/download/v1.12.12/EEMM.apk",
        "latest_url": "https://github.com/Patrox43-debug/EEMMa/releases/latest/download/EEMM.apk",
        "notes": "• Entrega de Accesorios: exportación individual a PDF con el formato institucional monocromático de actas de entrega.\n• Botón PDF individual por acta en historial de accesorios y descarga automática al registrar.",
        "published_at": "2026-12-04T08:55:00-03:00"
    }

def save_base64_image(data_uri: str, prefix: str) -> Optional[str]:
    """Guarda una imagen enviada como base64 data URI a disco con compresión y retorna la ruta relativa."""
    if not data_uri or not isinstance(data_uri, str) or not data_uri.startswith("data:image"):
        return None
    try:
        header, encoded = data_uri.split(",", 1)
        raw_bytes = base64.b64decode(encoded)
        img = Image.open(io.BytesIO(raw_bytes))

        # Corregir orientación EXIF si proviene de dispositivos móviles
        try:
            img = ImageOps.exif_transpose(img)
        except Exception:
            pass

        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        uid = uuid.uuid4().hex[:6]

        if prefix.startswith("firma"):
            # Para firmas: redimensionar si supera 800px y comprimir como PNG optimizado
            if img.width > 800:
                new_height = max(1, int(img.height * (800 / img.width)))
                img = img.resize((800, new_height), Image.Resampling.LANCZOS)
            filename = f"{prefix}_{timestamp}_{uid}.png"
            filepath = os.path.join(UPLOADS_DIR, filename)
            img.save(filepath, format="PNG", optimize=True)
        else:
            # Para fotos: convertir a RGB (reemplazar canal alfa por fondo blanco), redimensionar y comprimir JPEG
            if img.mode in ("RGBA", "LA", "P"):
                background = Image.new("RGB", img.size, (255, 255, 255))
                if img.mode == "P":
                    img = img.convert("RGBA")
                background.paste(img, mask=img.split()[-1] if img.mode == "RGBA" else None)
                img = background
            elif img.mode != "RGB":
                img = img.convert("RGB")

            # Redimensionar a un máximo de 1280px para mantener nitidez reduciendo peso drásticamente
            max_dim = 1280
            if img.width > max_dim or img.height > max_dim:
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

            filename = f"{prefix}_{timestamp}_{uid}.jpg"
            filepath = os.path.join(UPLOADS_DIR, filename)
            # Calidad 78 optimizada: reduce el tamaño a ~60-120 KB por foto
            img.save(filepath, format="JPEG", quality=78, optimize=True)

        return f"/uploads/{filename}"
    except Exception as e:
        print(f"Error procesando/comprimiendo imagen ({prefix}): {e}")
        return None

def normalize_rut(rut: str) -> str:
    """Normaliza un RUT chileno eliminando puntos, guiones y espacios."""
    if not rut:
        return ""
    return re.sub(r'[^0-9kK]', '', str(rut)).upper()

# Modelos Pydantic
class LoginRequest(BaseModel):
    rut: str
    password: str

class UserCreate(BaseModel):
    nombre: str
    rut: str
    correo: str
    password: str
    rol: Optional[str] = "tecnico"
    funcion: Optional[str] = "Tecnico EEMM"

class UserUpdate(BaseModel):
    nombre: str
    rut: str
    correo: str
    password: Optional[str] = None
    rol: Optional[str] = "tecnico"
    funcion: Optional[str] = "Tecnico EEMM"

class ChangePasswordRequest(BaseModel):
    user_id: int
    current_password: str
    new_password: str

class UserProfileUpdate(BaseModel):
    user_id: int
    correo: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None
    firma: Optional[str] = None  # Base64 data URI o "CLEAR"

class EquipoCreate(BaseModel):
    nombre: str
    marca: Optional[str] = ""
    modelo: Optional[str] = ""
    serie: Optional[str] = ""
    inventario: Optional[str] = ""
    fecha_fabricacion: Optional[str] = ""
    licitacion: Optional[str] = ""
    orden_compra: Optional[str] = ""
    proveedor: Optional[str] = ""
    rut_proveedor: Optional[str] = ""
    garantia: Optional[str] = ""
    categoria: Optional[str] = "GENERAL"
    estado: Optional[str] = "Operativo"
    ubicacion: Optional[str] = ""
    codigo_origen: Optional[int] = None
    detalles: Optional[str] = ""

class EquipoUpdate(BaseModel):
    nombre: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    serie: Optional[str] = None
    inventario: Optional[str] = None
    fecha_fabricacion: Optional[str] = None
    licitacion: Optional[str] = None
    orden_compra: Optional[str] = None
    proveedor: Optional[str] = None
    rut_proveedor: Optional[str] = None
    garantia: Optional[str] = None
    categoria: Optional[str] = None
    estado: Optional[str] = None
    ubicacion: Optional[str] = None
    codigo_origen: Optional[int] = None
    detalles: Optional[str] = None

class ChequeoCreate(BaseModel):
    usuario: str
    nombre_equipo: str
    marca: Optional[str] = ""
    modelo: Optional[str] = ""
    serie: Optional[str] = ""
    unidad: Optional[str] = ""
    categoria: Optional[str] = "GENERAL"
    respuestas: Optional[Any] = None
    obs: Optional[str] = ""
    fotos: Optional[List[str]] = []  # Lista de hasta 4 data URIs
    firma: Optional[str] = None      # Data URI del canvas
    firma_nombre: Optional[str] = ""
    fecha: Optional[str] = None      # Fecha original en caso de guardado offline

class ServicioRevisionCreate(BaseModel):
    folio: Optional[str] = None
    unidad: str
    fecha: Optional[str] = None
    usuario: Optional[str] = None
    tecnico: Optional[str] = None
    supervisor: Optional[str] = None
    obs_general: Optional[str] = ""
    total_equipos: Optional[int] = 0
    resumen_estados: Optional[str] = ""
    equipos: Optional[List[dict]] = []
    firma: Optional[str] = None
    firma_nombre: Optional[str] = ""

# Rutas de Autenticación con RUT
@app.post("/api/auth/login")
def login(creds: LoginRequest):
    rut_clean = normalize_rut(creds.rut)
    if not rut_clean:
        raise HTTPException(status_code=400, detail="Por favor ingresa un RUT válido")

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, nombre, rut, correo, password, funcion, tecnico, rol, firma
        FROM perfiles
    """)
    users = cursor.fetchall()
    conn.close()

    matched_user = None
    for u in users:
        if normalize_rut(u["rut"]) == rut_clean:
            matched_user = u
            break

    if not matched_user:
        raise HTTPException(status_code=401, detail="RUT no registrado en el sistema")
    
    # Validar contraseña
    if str(matched_user["password"]).strip() != str(creds.password).strip():
        raise HTTPException(status_code=401, detail="Contraseña incorrecta")

    return {
        "status": "ok",
        "user": {
            "id": matched_user["id"],
            "nombre": matched_user["nombre"],
            "rut": matched_user["rut"],
            "correo": matched_user["correo"],
            "funcion": matched_user["funcion"],
            "tecnico": matched_user["tecnico"] or matched_user["nombre"],
            "rol": matched_user["rol"],
            "firma": matched_user["firma"] if ("firma" in matched_user.keys() and matched_user["firma"]) else None
        }
    }

@app.post("/api/auth/change-password")
def change_password(data: ChangePasswordRequest):
    """Permite al usuario autenticado (especialmente técnicos) cambiar su contraseña."""
    if not data.new_password or len(data.new_password.strip()) < 4:
        raise HTTPException(status_code=400, detail="La nueva contraseña debe tener al menos 4 caracteres")

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, password, rut, nombre, rol FROM perfiles WHERE id = ?", (data.user_id,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if str(user["password"]).strip() != str(data.current_password).strip():
        conn.close()
        raise HTTPException(status_code=400, detail="La contraseña actual ingresada es incorrecta")

    cursor.execute("UPDATE perfiles SET password = ? WHERE id = ?", (data.new_password.strip(), data.user_id))
    conn.commit()
    conn.close()

    return {"status": "ok", "message": "Contraseña actualizada exitosamente"}

@app.get("/api/auth/profile/{user_id}")
def get_user_profile(user_id: int):
    """Obtiene los datos del perfil activo, incluyendo su firma registrada."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, nombre, rut, correo, funcion, tecnico, rol, firma
        FROM perfiles
        WHERE id = ?
    """, (user_id,))
    user = cursor.fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    user_dict = dict(user)
    if "tecnico" in user_dict and not user_dict["tecnico"]:
        user_dict["tecnico"] = user_dict["nombre"]
    return user_dict

@app.put("/api/auth/profile")
def update_user_profile(payload: UserProfileUpdate):
    """
    Permite al usuario autenticado editar sus datos de contacto (correo),
    actualizar su contraseña y registrar o actualizar su firma digital personal.
    """
    user_id = payload.user_id
    if not user_id:
        raise HTTPException(status_code=400, detail="Identificador de usuario inválido")

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, nombre, rut, correo, password, funcion, tecnico, rol, firma
        FROM perfiles
        WHERE id = ?
    """, (user_id,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # 1. Modificar correo si se especifica
    new_correo = (payload.correo or "").strip()
    if new_correo and new_correo.lower() != (user["correo"] or "").lower():
        if "@" not in new_correo or "." not in new_correo:
            conn.close()
            raise HTTPException(status_code=400, detail="Por favor ingresa un correo electrónico válido")
        cursor.execute("SELECT id FROM perfiles WHERE LOWER(correo) = LOWER(?) AND id != ?", (new_correo, user_id))
        if cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=400, detail="El correo electrónico ya está registrado por otro usuario")
        cursor.execute("UPDATE perfiles SET correo = ? WHERE id = ?", (new_correo, user_id))

    # 2. Modificar contraseña si se especifica
    if payload.new_password and payload.new_password.strip():
        new_pwd = payload.new_password.strip()
        if len(new_pwd) < 4:
            conn.close()
            raise HTTPException(status_code=400, detail="La nueva contraseña debe tener al menos 4 caracteres")
        if not payload.current_password or str(user["password"]).strip() != str(payload.current_password).strip():
            conn.close()
            raise HTTPException(status_code=400, detail="La contraseña actual ingresada es incorrecta")
        cursor.execute("UPDATE perfiles SET password = ? WHERE id = ?", (new_pwd, user_id))

    # 3. Modificar o eliminar firma si se especifica
    if payload.firma is not None:
        if payload.firma in ("CLEAR", ""):
            cursor.execute("UPDATE perfiles SET firma = NULL WHERE id = ?", (user_id,))
        elif isinstance(payload.firma, str) and payload.firma.startswith("data:image"):
            saved_ruta = save_base64_image(payload.firma, f"firma_usuario_{user_id}")
            if saved_ruta:
                cursor.execute("UPDATE perfiles SET firma = ? WHERE id = ?", (saved_ruta, user_id))
            else:
                conn.close()
                raise HTTPException(status_code=400, detail="No se pudo procesar la imagen de la firma enviada")

    conn.commit()

    cursor.execute("""
        SELECT id, nombre, rut, correo, funcion, tecnico, rol, firma
        FROM perfiles
        WHERE id = ?
    """, (user_id,))
    updated_user = dict(cursor.fetchone())
    conn.close()

    if "tecnico" in updated_user and not updated_user["tecnico"]:
        updated_user["tecnico"] = updated_user["nombre"]

    return {
        "status": "ok",
        "message": "Perfil y firma actualizados correctamente",
        "user": updated_user
    }

# ==============================================================================
# Rutas de Administración de Usuarios (CRUD)
# ==============================================================================
@app.get("/api/admin/users")
def get_admin_users():
    """Listar todos los usuarios para el panel de administración."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, nombre, rut, correo, password, funcion, tecnico, rol, created_at, firma
        FROM perfiles
        ORDER BY id ASC
    """)
    users = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return users

@app.post("/api/admin/users")
def create_admin_user(data: UserCreate):
    """Crear un nuevo usuario."""
    rut_clean = normalize_rut(data.rut)
    if not rut_clean:
        raise HTTPException(status_code=400, detail="El RUT proporcionado es inválido")

    conn = get_db()
    cursor = conn.cursor()

    # Verificar si el RUT ya existe
    cursor.execute("SELECT id, rut FROM perfiles")
    for row in cursor.fetchall():
        if normalize_rut(row["rut"]) == rut_clean:
            conn.close()
            raise HTTPException(status_code=400, detail=f"Ya existe un usuario con el RUT {data.rut}")

    # Verificar correo
    cursor.execute("SELECT id FROM perfiles WHERE LOWER(correo) = LOWER(?)", (data.correo.strip(),))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail=f"Ya existe un usuario con el correo {data.correo}")

    cursor.execute("""
        INSERT INTO perfiles (nombre, rut, correo, password, funcion, tecnico, rol)
        VALUES (?, ?, ?, ?, ?, ?, ?);
    """, (
        data.nombre.strip(),
        data.rut.strip(),
        data.correo.strip(),
        data.password.strip(),
        data.funcion.strip() if data.funcion else "Tecnico EEMM",
        data.nombre.strip(),
        data.rol.strip() if data.rol in ["administrador", "tecnico"] else "tecnico"
    ))
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return {"status": "ok", "id": new_id, "message": "Usuario creado exitosamente"}

@app.put("/api/admin/users/{user_id}")
def update_admin_user(user_id: int, data: UserUpdate):
    """Actualizar datos de un usuario existente."""
    rut_clean = normalize_rut(data.rut)
    if not rut_clean:
        raise HTTPException(status_code=400, detail="El RUT proporcionado es inválido")

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM perfiles WHERE id = ?", (user_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # Validar que otro usuario no tenga el mismo RUT
    cursor.execute("SELECT id, rut FROM perfiles WHERE id != ?", (user_id,))
    for row in cursor.fetchall():
        if normalize_rut(row["rut"]) == rut_clean:
            conn.close()
            raise HTTPException(status_code=400, detail=f"El RUT {data.rut} ya pertenece a otro usuario")

    # Actualizar con o sin contraseña
    if data.password and data.password.strip():
        cursor.execute("""
            UPDATE perfiles
            SET nombre = ?, rut = ?, correo = ?, password = ?, rol = ?, funcion = ?, tecnico = ?
            WHERE id = ?;
        """, (
            data.nombre.strip(),
            data.rut.strip(),
            data.correo.strip(),
            data.password.strip(),
            data.rol.strip(),
            data.funcion.strip() if data.funcion else "Tecnico EEMM",
            data.nombre.strip(),
            user_id
        ))
    else:
        cursor.execute("""
            UPDATE perfiles
            SET nombre = ?, rut = ?, correo = ?, rol = ?, funcion = ?, tecnico = ?
            WHERE id = ?;
        """, (
            data.nombre.strip(),
            data.rut.strip(),
            data.correo.strip(),
            data.rol.strip(),
            data.funcion.strip() if data.funcion else "Tecnico EEMM",
            data.nombre.strip(),
            user_id
        ))

    conn.commit()
    conn.close()
    return {"status": "ok", "message": "Usuario actualizado exitosamente"}

@app.delete("/api/admin/users/{user_id}")
def delete_admin_user(user_id: int):
    """Eliminar un usuario (no permite eliminar al último administrador)."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id, rol FROM perfiles WHERE id = ?", (user_id,))
    user = cursor.fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if user["rol"] == "administrador":
        cursor.execute("SELECT COUNT(*) FROM perfiles WHERE rol = 'administrador'")
        admin_count = cursor.fetchone()[0]
        if admin_count <= 1:
            conn.close()
            raise HTTPException(status_code=400, detail="No se puede eliminar el único administrador del sistema")

    cursor.execute("DELETE FROM perfiles WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return {"status": "ok", "message": "Usuario eliminado exitosamente"}

# ==============================================================================
# Rutas de Respaldo y Mantenimiento de Base de Datos (Exportar / Importar)
# ==============================================================================
@app.get("/api/admin/database/export")
def export_database():
    """Exportar copia de seguridad completa de la base de datos SQLite (.db)."""
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="Archivo de base de datos no encontrado")

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"eemm_backup_{timestamp}.db"
    temp_dir = tempfile.gettempdir()
    temp_backup_path = os.path.join(temp_dir, f"export_{uuid.uuid4().hex[:8]}_{filename}")

    try:
        # Usar API de respaldo nativo de SQLite para copia consistente y atómica
        src_conn = sqlite3.connect(DB_PATH)
        dst_conn = sqlite3.connect(temp_backup_path)
        with dst_conn:
            src_conn.backup(dst_conn)
        dst_conn.close()
        src_conn.close()

        def cleanup():
            if os.path.exists(temp_backup_path):
                try:
                    os.remove(temp_backup_path)
                except Exception:
                    pass

        return FileResponse(
            path=temp_backup_path,
            filename=filename,
            media_type="application/x-sqlite3",
            background=BackgroundTask(cleanup)
        )
    except Exception as e:
        if os.path.exists(temp_backup_path):
            try:
                os.remove(temp_backup_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=f"Error generando respaldo de la base de datos: {str(e)}")


@app.post("/api/admin/database/import")
async def import_database(file: UploadFile = File(...)):
    """Importar y restaurar la base de datos a partir de un archivo .db o .sql."""
    filename = file.filename or ""
    ext = os.path.splitext(filename)[1].lower()
    if ext not in [".db", ".sqlite", ".sqlite3", ".sql"]:
        raise HTTPException(
            status_code=400,
            detail="Formato no soportado. Debe seleccionar un archivo de base de datos (.db, .sqlite, .sqlite3 o .sql)"
        )

    temp_dir = tempfile.gettempdir()
    temp_import_path = os.path.join(temp_dir, f"import_{uuid.uuid4().hex[:8]}{ext}")
    temp_verified_db = os.path.join(temp_dir, f"verified_{uuid.uuid4().hex[:8]}.db")

    try:
        # Guardar archivo subido en ruta temporal
        contents = await file.read()
        if len(contents) == 0:
            raise HTTPException(status_code=400, detail="El archivo subido está vacío")

        with open(temp_import_path, "wb") as f:
            f.write(contents)

        # Si es .sql, creamos una base SQLite temporal y ejecutamos el script
        if ext == ".sql":
            sql_text = contents.decode("utf-8-sig", errors="replace")
            test_conn = sqlite3.connect(temp_verified_db)
            try:
                test_conn.executescript(sql_text)
                test_conn.commit()
            except Exception as sql_err:
                test_conn.close()
                raise HTTPException(
                    status_code=400,
                    detail=f"Error al procesar archivo SQL: {str(sql_err)}"
                )
        else:
            # Es un archivo SQLite binario (.db)
            # Verificar cabecera mágica de SQLite
            if len(contents) < 16 or contents[:15] != b"SQLite format 3":
                raise HTTPException(
                    status_code=400,
                    detail="El archivo proporcionado no es una base de datos SQLite válida (cabecera corrupta)"
                )
            shutil.copyfile(temp_import_path, temp_verified_db)
            test_conn = sqlite3.connect(temp_verified_db)

        # Verificar integridad y presencia de tablas requeridas
        cursor = test_conn.cursor()
        cursor.execute("PRAGMA quick_check;")
        check_res = cursor.fetchone()
        if not check_res or check_res[0] != "ok":
            test_conn.close()
            raise HTTPException(status_code=400, detail="La base de datos subida no superó la verificación de integridad de SQLite")

        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        if "perfiles" not in tables:
            test_conn.close()
            raise HTTPException(
                status_code=400,
                detail="La base de datos no contiene la tabla esencial 'perfiles'. No es un respaldo válido de EEMM."
            )

        # Obtener estadísticas de los datos que se van a restaurar
        stats = {}
        for tbl in ["perfiles", "equipos", "registros", "inventario", "inventario_movimientos", "unidades", "reparaciones"]:
            if tbl in tables:
                cursor.execute(f"SELECT COUNT(*) FROM {tbl}")
                stats[tbl] = cursor.fetchone()[0]
            else:
                stats[tbl] = 0

        test_conn.close()

        # Generar respaldo automático de seguridad de la base actual antes de sobrescribir
        if os.path.exists(DB_PATH):
            backup_safety = f"{DB_PATH}.bak_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
            try:
                shutil.copyfile(DB_PATH, backup_safety)
                print(f"[INFO] Respaldo automático de seguridad creado en: {backup_safety}")
            except Exception as bak_err:
                print(f"[WARN] No se pudo crear respaldo preventivo: {bak_err}")

        # Reemplazar la base de datos activa con la verificada
        shutil.copyfile(temp_verified_db, DB_PATH)

        # Asegurar índices y estructuras actualizadas
        ensure_db_initialized()

        return {
            "status": "ok",
            "message": "Base de datos restaurada exitosamente",
            "filename": filename,
            "stats": {
                "usuarios": stats.get("perfiles", 0),
                "equipos": stats.get("equipos", 0),
                "chequeos": stats.get("registros", 0),
                "inventario": stats.get("inventario", 0),
                "unidades": stats.get("unidades", 0),
                "reparaciones": stats.get("reparaciones", 0)
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al restaurar la base de datos: {str(e)}")
    finally:
        # Limpieza de temporales
        for p in [temp_import_path, temp_verified_db]:
            if os.path.exists(p):
                try:
                    os.remove(p)
                except Exception:
                    pass

# Rutas de Catálogos (Equipos y Unidades)
EQUIPOS_SELECT_COLS = """
    id_equipo, codigo_origen, nombre, marca, modelo, serie,
    inventario, fecha_fabricacion, licitacion, orden_compra,
    proveedor, rut_proveedor, garantia, categoria, estado,
    ubicacion, detalles, created_at
"""

@app.get("/api/equipos")
def get_equipos(
    q: Optional[str] = Query(None, description="Término de búsqueda"),
    estado: Optional[str] = Query(None, description="Filtrar por estado operativo"),
    ubicacion: Optional[str] = Query(None, description="Filtrar por servicio o ubicación"),
    limit: int = 50
):
    conn = get_db()
    cursor = conn.cursor()
    conditions = []
    params = []

    if q and q.strip():
        term = f"%{q.strip()}%"
        conditions.append("""(
            nombre LIKE ? OR serie LIKE ? OR marca LIKE ? OR modelo LIKE ?
            OR COALESCE(inventario, '') LIKE ?
            OR COALESCE(ubicacion, '') LIKE ?
            OR COALESCE(licitacion, '') LIKE ?
            OR COALESCE(orden_compra, '') LIKE ?
            OR COALESCE(proveedor, '') LIKE ?
            OR COALESCE(rut_proveedor, '') LIKE ?
        )""")
        params.extend([term] * 10)

    if estado and estado.strip():
        conditions.append("LOWER(TRIM(COALESCE(estado, ''))) = LOWER(TRIM(?))")
        params.append(estado.strip())

    if ubicacion and ubicacion.strip():
        conditions.append("LOWER(TRIM(COALESCE(ubicacion, ''))) = LOWER(TRIM(?))")
        params.append(ubicacion.strip())

    where_sql = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    order_sql = "ORDER BY nombre ASC" if (q and q.strip()) else "ORDER BY id_equipo ASC"
    params.append(max(1, min(limit, 5000)))

    cursor.execute(f"""
        SELECT {EQUIPOS_SELECT_COLS}
        FROM equipos
        {where_sql}
        {order_sql}
        LIMIT ?
    """, tuple(params))

    equipos = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return equipos

@app.get("/api/equipos/{id_equipo}")
def get_equipo_detail(id_equipo: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE id_equipo = ?", (id_equipo,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Equipo no encontrado")
    return dict(row)

@app.post("/api/equipos")
def create_equipo(eq: EquipoCreate):
    if not eq.nombre or not eq.nombre.strip():
        raise HTTPException(status_code=400, detail="El nombre del equipo médico es obligatorio.")
    
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO equipos (
                codigo_origen, nombre, marca, modelo, serie,
                inventario, fecha_fabricacion, licitacion, orden_compra,
                proveedor, rut_proveedor, garantia,
                categoria, estado, ubicacion, detalles
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            eq.codigo_origen,
            eq.nombre.strip(),
            eq.marca.strip() if eq.marca else None,
            eq.modelo.strip() if eq.modelo else None,
            eq.serie.strip() if eq.serie else "S/N",
            eq.inventario.strip() if eq.inventario else None,
            eq.fecha_fabricacion.strip() if eq.fecha_fabricacion else None,
            eq.licitacion.strip() if eq.licitacion else None,
            eq.orden_compra.strip() if eq.orden_compra else None,
            eq.proveedor.strip() if eq.proveedor else None,
            eq.rut_proveedor.strip() if eq.rut_proveedor else None,
            eq.garantia.strip() if eq.garantia else None,
            (eq.categoria or "GENERAL").strip().upper(),
            (eq.estado or "Operativo").strip(),
            eq.ubicacion.strip() if eq.ubicacion else None,
            eq.detalles.strip() if eq.detalles else None
        ))
        conn.commit()
        id_creado = cursor.lastrowid
        cursor.execute(f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE id_equipo = ?", (id_creado,))
        nuevo = dict(cursor.fetchone())
        return nuevo
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al registrar equipo: {str(e)}")
    finally:
        conn.close()

@app.put("/api/equipos/{id_equipo}")
def update_equipo(id_equipo: int, eq: EquipoUpdate):
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM equipos WHERE id_equipo = ?", (id_equipo,))
        existing = cursor.fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Equipo médico no encontrado.")

        current = dict(existing)
        payload = eq.model_dump(exclude_unset=True) if hasattr(eq, "model_dump") else eq.dict(exclude_unset=True)

        if "nombre" in payload and (not payload["nombre"] or not str(payload["nombre"]).strip()):
            raise HTTPException(status_code=400, detail="El nombre del equipo médico es obligatorio.")

        def _clean_str(val):
            if val is None:
                return None
            s = str(val).strip()
            return s if s != "" else None

        updated = {
            "codigo_origen": payload["codigo_origen"] if "codigo_origen" in payload else current.get("codigo_origen"),
            "nombre": str(payload["nombre"]).strip() if "nombre" in payload else current.get("nombre"),
            "marca": _clean_str(payload["marca"]) if "marca" in payload else current.get("marca"),
            "modelo": _clean_str(payload["modelo"]) if "modelo" in payload else current.get("modelo"),
            "serie": (_clean_str(payload["serie"]) or "S/N") if "serie" in payload else current.get("serie"),
            "inventario": _clean_str(payload["inventario"]) if "inventario" in payload else current.get("inventario"),
            "fecha_fabricacion": _clean_str(payload["fecha_fabricacion"]) if "fecha_fabricacion" in payload else current.get("fecha_fabricacion"),
            "licitacion": _clean_str(payload["licitacion"]) if "licitacion" in payload else current.get("licitacion"),
            "orden_compra": _clean_str(payload["orden_compra"]) if "orden_compra" in payload else current.get("orden_compra"),
            "proveedor": _clean_str(payload["proveedor"]) if "proveedor" in payload else current.get("proveedor"),
            "rut_proveedor": _clean_str(payload["rut_proveedor"]) if "rut_proveedor" in payload else current.get("rut_proveedor"),
            "garantia": _clean_str(payload["garantia"]) if "garantia" in payload else current.get("garantia"),
            "categoria": (_clean_str(payload["categoria"]) or "GENERAL").upper() if "categoria" in payload else current.get("categoria"),
            "estado": (_clean_str(payload["estado"]) or "Operativo") if "estado" in payload else current.get("estado"),
            "ubicacion": _clean_str(payload["ubicacion"]) if "ubicacion" in payload else current.get("ubicacion"),
            "detalles": _clean_str(payload["detalles"]) if "detalles" in payload else current.get("detalles"),
        }

        cursor.execute("""
            UPDATE equipos
            SET codigo_origen = ?, nombre = ?, marca = ?, modelo = ?, serie = ?,
                inventario = ?, fecha_fabricacion = ?, licitacion = ?, orden_compra = ?,
                proveedor = ?, rut_proveedor = ?, garantia = ?,
                categoria = ?, estado = ?, ubicacion = ?, detalles = ?
            WHERE id_equipo = ?
        """, (
            updated["codigo_origen"], updated["nombre"], updated["marca"], updated["modelo"], updated["serie"],
            updated["inventario"], updated["fecha_fabricacion"], updated["licitacion"], updated["orden_compra"],
            updated["proveedor"], updated["rut_proveedor"], updated["garantia"],
            updated["categoria"], updated["estado"], updated["ubicacion"], updated["detalles"],
            id_equipo
        ))

        estado_ant = current.get("estado") or "Operativo"
        ubic_ant = current.get("ubicacion") or ""
        estado_nvo = updated["estado"] or "Operativo"
        ubic_nvo = updated["ubicacion"] or ""
        if estado_ant != estado_nvo or ubic_ant != ubic_nvo:
            _ensure_equipo_historial_table(cursor)
            detalles_cambio = []
            if estado_ant != estado_nvo:
                detalles_cambio.append(f"Estado: {estado_ant} → {estado_nvo}")
            if ubic_ant != ubic_nvo:
                detalles_cambio.append(f"Ubicación: {ubic_ant or 'Sin asignar'} → {ubic_nvo or 'Sin asignar'}")
            cursor.execute("""
                INSERT INTO equipo_historial (
                    id_equipo, folio_documento, tipo_evento, estado_anterior, estado_nuevo,
                    ubicacion_anterior, ubicacion_nueva, servicio, usuario, detalle,
                    referencia_tipo, referencia_id, fecha
                ) VALUES (?, NULL, 'ACTUALIZACION_FICHA', ?, ?, ?, ?, ?, 'Catálogo EEMM', ?, 'equipo', ?, datetime('now', 'localtime'))
            """, (
                id_equipo, estado_ant, estado_nvo, ubic_ant or None, ubic_nvo or None,
                ubic_nvo or None, " | ".join(detalles_cambio), id_equipo
            ))

        conn.commit()
        cursor.execute(f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE id_equipo = ?", (id_equipo,))
        return dict(cursor.fetchone())
    except HTTPException:
        raise
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Error al actualizar equipo: {str(e)}")
    finally:
        conn.close()


def _is_generic_id_token(val: Optional[str]) -> bool:
    s = (val or "").strip().upper()
    return s in ("", "S/N", "S/S", "S/I", "SN", "N/A", "NA", "-", "--", "VARIOS")


def _find_matching_equipo(
    cursor,
    id_equipo: Optional[int] = None,
    nombre: Optional[str] = None,
    marca: Optional[str] = None,
    modelo: Optional[str] = None,
    serie: Optional[str] = None,
    inventario: Optional[str] = None
) -> Optional[dict]:
    """Busca un equipo en el catálogo maestro por id_equipo, inventario, serie o nombre+marca+modelo."""
    if id_equipo:
        cursor.execute(f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE id_equipo = ? LIMIT 1", (id_equipo,))
        r = cursor.fetchone()
        if r:
            return dict(r)

    inv_c = (inventario or "").strip()
    if not _is_generic_id_token(inv_c):
        cursor.execute(
            f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE LOWER(TRIM(COALESCE(inventario, ''))) = LOWER(?) LIMIT 1",
            (inv_c,)
        )
        r = cursor.fetchone()
        if r:
            return dict(r)
        # También buscar por INV-<codigo_origen> o serie igual al inventario
        if inv_c.upper().startswith("INV-") and inv_c[4:].isdigit():
            cursor.execute(
                f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE codigo_origen = ? LIMIT 1",
                (int(inv_c[4:]),)
            )
            r = cursor.fetchone()
            if r:
                return dict(r)

    ser_c = (serie or "").strip()
    if not _is_generic_id_token(ser_c):
        cursor.execute(
            f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE LOWER(TRIM(COALESCE(serie, ''))) = LOWER(?) LIMIT 1",
            (ser_c,)
        )
        r = cursor.fetchone()
        if r:
            return dict(r)

    nom_c = (nombre or "").strip()
    if nom_c:
        mar_c = (marca or "").strip()
        mod_c = (modelo or "").strip()
        if mar_c and mod_c:
            cursor.execute(
                f"""SELECT {EQUIPOS_SELECT_COLS} FROM equipos
                    WHERE LOWER(TRIM(nombre)) = LOWER(?)
                      AND LOWER(TRIM(COALESCE(marca, ''))) = LOWER(?)
                      AND LOWER(TRIM(COALESCE(modelo, ''))) = LOWER(?)
                    LIMIT 1""",
                (nom_c, mar_c, mod_c)
            )
            r = cursor.fetchone()
            if r:
                return dict(r)
        cursor.execute(
            f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE LOWER(TRIM(nombre)) = LOWER(?) LIMIT 1",
            (nom_c,)
        )
        r = cursor.fetchone()
        if r:
            return dict(r)
    return None


def _sync_equipo_estado_y_historial(
    cursor,
    item_dict: dict,
    estado_nuevo: Optional[str],
    ubicacion_nueva: Optional[str],
    servicio: Optional[str],
    folio: str,
    tipo_evento: str,
    usuario: str,
    detalle: str,
    referencia_tipo: str,
    referencia_id: int
):
    """Sincroniza estado y ubicación en tabla equipos cuando cambia en un acta y registra el historial."""
    _ensure_equipo_historial_table(cursor)
    matched = _find_matching_equipo(
        cursor,
        id_equipo=item_dict.get("id_equipo"),
        nombre=item_dict.get("nombre_equipo") or item_dict.get("nombre"),
        marca=item_dict.get("marca"),
        modelo=item_dict.get("modelo"),
        serie=item_dict.get("serie"),
        inventario=item_dict.get("inventario")
    )

    est_nvo = (estado_nuevo or "").strip() or None
    ubi_nvo = (ubicacion_nueva or "").strip() or (servicio or "").strip() or None

    if matched:
        id_eq = matched["id_equipo"]
        est_ant = matched.get("estado") or "Operativo"
        ubi_ant = matched.get("ubicacion") or None
        final_est = est_nvo or est_ant
        final_ubi = ubi_nvo if ubi_nvo is not None else ubi_ant

        inv_actual = matched.get("inventario")
        inv_item = (item_dict.get("inventario") or "").strip()
        final_inv = inv_actual if not _is_generic_id_token(inv_actual) else (inv_item if not _is_generic_id_token(inv_item) else inv_actual)

        cursor.execute(
            "UPDATE equipos SET estado = ?, ubicacion = ?, inventario = ? WHERE id_equipo = ?",
            (final_est, final_ubi, final_inv, id_eq)
        )
        item_dict["id_equipo"] = id_eq

        cursor.execute("""
            INSERT INTO equipo_historial (
                id_equipo, folio_documento, tipo_evento, estado_anterior, estado_nuevo,
                ubicacion_anterior, ubicacion_nueva, servicio, usuario, detalle,
                referencia_tipo, referencia_id, fecha
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
        """, (
            id_eq, folio, tipo_evento, est_ant, final_est,
            ubi_ant, final_ubi, servicio or final_ubi, usuario, detalle,
            referencia_tipo, referencia_id
        ))
    else:
        cursor.execute("""
            INSERT INTO equipo_historial (
                id_equipo, folio_documento, tipo_evento, estado_anterior, estado_nuevo,
                ubicacion_anterior, ubicacion_nueva, servicio, usuario, detalle,
                referencia_tipo, referencia_id, fecha
            ) VALUES (NULL, ?, ?, NULL, ?, NULL, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
        """, (
            folio, tipo_evento, est_nvo or "Operativo", ubi_nvo,
            servicio or ubi_nvo, usuario, detalle, referencia_tipo, referencia_id
        ))


@app.get("/api/equipos/{id_equipo}/historial")
def get_equipo_historial_y_documentos(id_equipo: int):
    """Retorna el historial completo de estados/eventos y documentos relacionados (PDFs) de un equipo médico."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_equipo_historial_table(cursor)
    _ensure_entregas_equipos_table(cursor)

    cursor.execute(f"SELECT {EQUIPOS_SELECT_COLS} FROM equipos WHERE id_equipo = ?", (id_equipo,))
    eq_row = cursor.fetchone()
    if not eq_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Equipo médico no encontrado")

    equipo = dict(eq_row)
    nom_eq = (equipo.get("nombre") or "").strip()
    ser_eq = (equipo.get("serie") or "").strip()
    inv_eq = (equipo.get("inventario") or "").strip()
    mar_eq = (equipo.get("marca") or "").strip()
    mod_eq = (equipo.get("modelo") or "").strip()

    historial = []
    documentos = []
    seen_docs = set()

    def _add_doc(doc_key: str, doc_obj: dict):
        if doc_key in seen_docs:
            return
        seen_docs.add(doc_key)
        documentos.append(doc_obj)

    def _matches_item(item_nom: str, item_ser: str, item_inv: str, item_id: Any = None, item_mar: str = "", item_mod: str = "") -> bool:
        if item_id is not None and str(item_id).isdigit() and int(item_id) == id_equipo:
            return True
        if not _is_generic_id_token(inv_eq) and (item_inv or "").strip().lower() == inv_eq.lower():
            return True
        if not _is_generic_id_token(ser_eq) and (item_ser or "").strip().lower() == ser_eq.lower():
            return True
        if not _is_generic_id_token(inv_eq) and (item_ser or "").strip().lower() == inv_eq.lower():
            return True
        if nom_eq and (item_nom or "").strip().lower() == nom_eq.lower():
            if _is_generic_id_token(ser_eq):
                if mar_eq and mod_eq:
                    return (item_mar or "").strip().lower() == mar_eq.lower() and (item_mod or "").strip().lower() == mod_eq.lower()
                return True
        return False

    # 1. Eventos registrados en equipo_historial
    cursor.execute("""
        SELECT id, id_equipo, folio_documento, tipo_evento, estado_anterior, estado_nuevo,
               ubicacion_anterior, ubicacion_nueva, servicio, usuario, detalle,
               referencia_tipo, referencia_id,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM equipo_historial
        WHERE id_equipo = ?
        ORDER BY fecha DESC, id DESC
    """, (id_equipo,))
    for r in cursor.fetchall():
        d = dict(r)
        pdf_url = None
        if d.get("referencia_tipo") == "entrega_equipo" and d.get("referencia_id"):
            pdf_url = f"/api/entregas-equipos/{d['referencia_id']}/pdf"
        historial.append({
            "fuente": "historial",
            "fecha": d.get("fecha") or "",
            "fecha_fmt": d.get("fecha_fmt") or d.get("fecha") or "",
            "tipo": d.get("tipo_evento") or "EVENTO",
            "folio": d.get("folio_documento") or "",
            "estado_anterior": d.get("estado_anterior"),
            "estado_nuevo": d.get("estado_nuevo"),
            "ubicacion_anterior": d.get("ubicacion_anterior"),
            "ubicacion_nueva": d.get("ubicacion_nueva"),
            "servicio": d.get("servicio") or "",
            "usuario": d.get("usuario") or "Unidad EEMM",
            "detalle": d.get("detalle") or "",
            "pdf_url": pdf_url
        })

    # 2. Actas de Entrega / Retiro relacionadas
    cursor.execute("""
        SELECT id, folio, COALESCE(tipo_acta, 'ENTREGA') as tipo_acta,
               nombre_equipo, marca, modelo, serie, inventario,
               servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
               observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_equipos
        ORDER BY id DESC
    """)
    for r in cursor.fetchall():
        act = _parse_entrega_equipo_row(dict(r))
        items_act = act.get("items") or []
        matched_act = False
        for it in items_act:
            if _matches_item(
                it.get("nombre_equipo") or "",
                it.get("serie") or "",
                it.get("inventario") or "",
                it.get("id_equipo"),
                it.get("marca") or "",
                it.get("modelo") or ""
            ):
                matched_act = True
                break
        if not matched_act:
            matched_act = _matches_item(
                act.get("nombre_equipo") or "",
                act.get("serie") or "",
                act.get("inventario") or "",
                None,
                act.get("marca") or "",
                act.get("modelo") or ""
            )

        if matched_act:
            tipo_a = (act.get("tipo_acta") or "ENTREGA").upper()
            folio_a = act.get("folio") or f"{'RET' if tipo_a == 'RETIRO' else 'ENT'}-EQ-{act['id']}"
            titulo_doc = f"Acta de {'Retiro' if tipo_a == 'RETIRO' else 'Entrega'} ({folio_a})"
            est_a = act.get("estado_equipo") or "Operativo"
            ubi_a = act.get("ubicacion") or act.get("servicio") or ""
            _add_doc(f"entrega_eq_{act['id']}", {
                "tipo": f"ACTA_{tipo_a}",
                "etiqueta": "Acta de Retiro" if tipo_a == "RETIRO" else "Acta de Entrega",
                "folio": folio_a,
                "fecha": act.get("fecha") or "",
                "fecha_fmt": act.get("fecha_fmt") or act.get("fecha") or "",
                "titulo": titulo_doc,
                "subtitulo": f"Servicio: {act.get('servicio') or '-'} · Ubicación: {ubi_a or '-'} · Estado: {est_a}",
                "estado_equipo": est_a,
                "ubicacion": ubi_a,
                "servicio": act.get("servicio") or "",
                "usuario": act.get("usuario_entrega") or "",
                "pdf_url": f"/api/entregas-equipos/{act['id']}/pdf",
                "download_filename": f"Acta_{'Retiro' if tipo_a == 'RETIRO' else 'Entrega'}_{folio_a.replace('/', '_')}.pdf"
            })
            # Si aún no hay evento en equipo_historial para esta acta, añadirlo al timeline
            already_in_hist = any(
                h.get("folio") == folio_a and h.get("fuente") == "historial"
                for h in historial
            )
            if not already_in_hist:
                historial.append({
                    "fuente": "acta",
                    "fecha": act.get("fecha") or "",
                    "fecha_fmt": act.get("fecha_fmt") or act.get("fecha") or "",
                    "tipo": tipo_a,
                    "folio": folio_a,
                    "estado_anterior": None,
                    "estado_nuevo": est_a,
                    "ubicacion_anterior": None,
                    "ubicacion_nueva": ubi_a,
                    "servicio": act.get("servicio") or "",
                    "usuario": act.get("usuario_entrega") or "Técnico EEMM",
                    "detalle": act.get("observaciones") or f"{'Retiro desde' if tipo_a == 'RETIRO' else 'Entrega a'} {act.get('servicio') or ''}",
                    "pdf_url": f"/api/entregas-equipos/{act['id']}/pdf"
                })

    # 3. Chequeos Preventivos Individuales (tabla registros)
    cursor.execute("""
        SELECT id_registro, strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha,
               usuario, nombre_equipo, marca, modelo, serie, unidad, categoria, obs, idpdf
        FROM registros
        ORDER BY fecha DESC, id_registro DESC
        LIMIT 500
    """)
    for r in cursor.fetchall():
        reg = dict(r)
        if _matches_item(
            reg.get("nombre_equipo") or "",
            reg.get("serie") or "",
            "",
            None,
            reg.get("marca") or "",
            reg.get("modelo") or ""
        ):
            folio_chk = reg.get("idpdf") or f"CHK-{reg['id_registro']}"
            _add_doc(f"chequeo_{reg['id_registro']}", {
                "tipo": "CHEQUEO",
                "etiqueta": "Chequeo Preventivo",
                "folio": folio_chk,
                "fecha": reg.get("fecha") or "",
                "fecha_fmt": reg.get("fecha_fmt") or reg.get("fecha") or "",
                "titulo": f"Chequeo Preventivo ({folio_chk})",
                "subtitulo": f"Servicio: {reg.get('unidad') or '-'} · Técnico: {reg.get('usuario') or '-'}",
                "estado_equipo": "",
                "ubicacion": reg.get("unidad") or "",
                "servicio": reg.get("unidad") or "",
                "usuario": reg.get("usuario") or "",
                "pdf_url": f"/api/chequeos/{reg['id_registro']}/pdf",
                "download_filename": f"Chequeo_EEMM_{reg['id_registro']}.pdf"
            })
            historial.append({
                "fuente": "chequeo",
                "fecha": reg.get("fecha") or "",
                "fecha_fmt": reg.get("fecha_fmt") or reg.get("fecha") or "",
                "tipo": "CHEQUEO_PREVENTIVO",
                "folio": folio_chk,
                "estado_anterior": None,
                "estado_nuevo": None,
                "ubicacion_anterior": None,
                "ubicacion_nueva": reg.get("unidad") or None,
                "servicio": reg.get("unidad") or "",
                "usuario": reg.get("usuario") or "Técnico EEMM",
                "detalle": reg.get("obs") or f"Chequeo preventivo ({reg.get('categoria') or 'GENERAL'})",
                "pdf_url": f"/api/chequeos/{reg['id_registro']}/pdf"
            })

    # 4. Revisiones Consolidadas por Servicio (tabla revisiones_servicio)
    try:
        cursor.execute("""
            SELECT id_revision, folio, unidad, strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha,
                   usuario, supervisor, obs_general, equipos_json
            FROM revisiones_servicio
            ORDER BY fecha DESC, id_revision DESC
            LIMIT 200
        """)
        for r in cursor.fetchall():
            rev = dict(r)
            eq_list = []
            try:
                eq_list = json.loads(rev.get("equipos_json") or "[]")
            except Exception:
                eq_list = []
            found_eq = None
            for it in eq_list:
                if _matches_item(
                    it.get("nombre") or it.get("nombre_equipo") or "",
                    it.get("serie") or "",
                    it.get("inventario") or "",
                    it.get("id_equipo"),
                    it.get("marca") or "",
                    it.get("modelo") or ""
                ):
                    found_eq = it
                    break
            if found_eq:
                folio_rev = rev.get("folio") or str(rev["id_revision"])
                est_rev = found_eq.get("estado") or ""
                _add_doc(f"rev_{rev['id_revision']}", {
                    "tipo": "REVISION_SERVICIO",
                    "etiqueta": "Revisión Servicio",
                    "folio": folio_rev,
                    "fecha": rev.get("fecha") or "",
                    "fecha_fmt": rev.get("fecha_fmt") or rev.get("fecha") or "",
                    "titulo": f"Revisión por Servicio ({folio_rev})",
                    "subtitulo": f"Servicio: {rev.get('unidad') or '-'} · Estado en revisión: {est_rev or '-'}",
                    "estado_equipo": est_rev,
                    "ubicacion": rev.get("unidad") or "",
                    "servicio": rev.get("unidad") or "",
                    "usuario": rev.get("usuario") or "",
                    "pdf_url": f"/api/revisiones-servicio/{folio_rev}/pdf",
                    "download_filename": f"Reporte_Servicio_{folio_rev}.pdf"
                })
                historial.append({
                    "fuente": "revision_servicio",
                    "fecha": rev.get("fecha") or "",
                    "fecha_fmt": rev.get("fecha_fmt") or rev.get("fecha") or "",
                    "tipo": "REVISION_SERVICIO",
                    "folio": folio_rev,
                    "estado_anterior": None,
                    "estado_nuevo": est_rev or None,
                    "ubicacion_anterior": None,
                    "ubicacion_nueva": rev.get("unidad") or None,
                    "servicio": rev.get("unidad") or "",
                    "usuario": rev.get("usuario") or "Técnico EEMM",
                    "detalle": found_eq.get("obs") or rev.get("obs_general") or f"Inspección en servicio {rev.get('unidad') or ''}",
                    "pdf_url": f"/api/revisiones-servicio/{folio_rev}/pdf"
                })
    except Exception:
        pass

    # 5. Reparaciones registradas (tabla reparaciones)
    try:
        cursor.execute("""
            SELECT id_reparacion, strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha,
                   usuario, equipo, marca, modelo, serie, destino, parte_reparada, obs
            FROM reparaciones
            ORDER BY id_reparacion DESC
            LIMIT 300
        """)
        for r in cursor.fetchall():
            rep = dict(r)
            if _matches_item(
                rep.get("equipo") or "",
                rep.get("serie") or "",
                "",
                None,
                rep.get("marca") or "",
                rep.get("modelo") or ""
            ):
                historial.append({
                    "fuente": "reparacion",
                    "fecha": rep.get("fecha") or "",
                    "fecha_fmt": rep.get("fecha_fmt") or rep.get("fecha") or "",
                    "tipo": "REPARACION",
                    "folio": f"REP-{rep['id_reparacion']}",
                    "estado_anterior": None,
                    "estado_nuevo": None,
                    "ubicacion_anterior": None,
                    "ubicacion_nueva": rep.get("destino") or None,
                    "servicio": rep.get("destino") or "",
                    "usuario": rep.get("usuario") or "Técnico EEMM",
                    "detalle": f"Parte: {rep.get('parte_reparada') or '-'}. {rep.get('obs') or ''}".strip(),
                    "pdf_url": None
                })
    except Exception:
        pass

    conn.close()

    historial.sort(key=lambda x: str(x.get("fecha") or ""), reverse=True)
    documentos.sort(key=lambda x: str(x.get("fecha") or ""), reverse=True)

    return {
        "equipo": equipo,
        "historial": historial,
        "documentos": documentos
    }

@app.get("/api/unidades")
def get_unidades():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT nombre FROM unidades ORDER BY nombre COLLATE NOCASE ASC")
    rows = cursor.fetchall()
    conn.close()
    if rows:
        return [row["nombre"] for row in rows]
    return SERVICIOS_CLINICOS_OFICIALES

# Rutas de Chequeos Preventivos
@app.post("/api/chequeos")
def create_chequeo(data: ChequeoCreate):
    conn = get_db()
    cursor = conn.cursor()

    # Procesar hasta 4 fotos
    foto_rutas = [None, None, None, None]
    if data.fotos:
        for idx, foto_b64 in enumerate(data.fotos[:4]):
            if foto_b64:
                ruta = save_base64_image(foto_b64, f"foto_{idx+1}")
                foto_rutas[idx] = ruta

    # Procesar firma
    firma_ruta = None
    if data.firma:
        firma_ruta = save_base64_image(data.firma, "firma")

    # Formatear respuestas
    respuestas_str = ""
    if isinstance(data.respuestas, list):
        respuestas_str = " | ".join([f"{item.get('item', '')}: {item.get('val', 'OK')}" for item in data.respuestas])
    elif isinstance(data.respuestas, str):
        respuestas_str = data.respuestas

    fecha_efectiva = (data.fecha and data.fecha.strip()) or datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    cursor.execute("""
        INSERT INTO registros (
            fecha, usuario, nombre_equipo, marca, modelo, serie, unidad, categoria,
            respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4, firma_data, firma_nombre
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    """, (
        fecha_efectiva,
        data.usuario or "Técnico",
        data.nombre_equipo or "Equipo",
        data.marca or "",
        data.modelo or "",
        data.serie or "",
        data.unidad or "",
        (data.categoria or "GENERAL").strip().upper(),
        respuestas_str,
        data.obs or "",
        f"PDF-{int(datetime.now().timestamp())}",
        foto_rutas[0],
        foto_rutas[1],
        foto_rutas[2],
        foto_rutas[3],
        firma_ruta,
        data.firma_nombre or ""
    ))
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return {
        "status": "ok",
        "id_registro": new_id,
        "message": "Chequeo preventivo registrado exitosamente",
        "fotos": [f for f in foto_rutas if f],
        "firma": firma_ruta
    }

@app.get("/api/chequeos")
def get_chequeos(
    usuario: Optional[str] = None,
    unidad: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 50
):
    conn = get_db()
    cursor = conn.cursor()

    conditions = []
    params = []

    if usuario and usuario.strip():
        conditions.append("LOWER(usuario) = LOWER(?)")
        params.append(usuario.strip())
    if unidad and unidad.strip():
        conditions.append("LOWER(unidad) = LOWER(?)")
        params.append(unidad.strip())
    if q and q.strip():
        term = f"%{q.strip()}%"
        conditions.append("(nombre_equipo LIKE ? OR serie LIKE ? OR obs LIKE ?)")
        params.extend([term, term, term])

    where_clause = "WHERE " + " AND ".join(conditions) if conditions else ""
    query = f"""
        SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie,
               unidad, categoria, respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4,
               firma_data, firma_nombre, created_at
        FROM registros
        {where_clause}
        ORDER BY id_registro DESC
        LIMIT ?
    """
    params.append(limit)
    cursor.execute(query, params)
    chequeos = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return chequeos

@app.get("/api/chequeos/{id_or_folio}")
def get_chequeo_detail(id_or_folio: str):
    conn = get_db()
    cursor = conn.cursor()
    id_str = str(id_or_folio).strip()
    row = None
    if id_str.isdigit() and len(id_str) <= 8:
        cursor.execute("""
            SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie,
                   unidad, categoria, respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4,
                   firma_data, firma_nombre, created_at
            FROM registros
            WHERE id_registro = ?
        """, (int(id_str),))
        row = cursor.fetchone()

    if not row:
        cursor.execute("""
            SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie,
                   unidad, categoria, respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4,
                   firma_data, firma_nombre, created_at
            FROM registros
            WHERE idpdf = ? OR id_registro = ?
        """, (id_str, id_str))
        row = cursor.fetchone()

    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Registro no encontrado")
    return dict(row)

@app.get("/api/chequeos/{id_or_folio}/pdf")
def get_chequeo_pdf(id_or_folio: str, download: bool = False):
    """Genera y descarga el reporte oficial en PDF del chequeo preventivo bajo demanda."""
    conn = get_db()
    cursor = conn.cursor()
    id_str = str(id_or_folio).strip()
    row = None
    if id_str.isdigit() and len(id_str) <= 8:
        cursor.execute("""
            SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie,
                   unidad, categoria, respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4,
                   firma_data, firma_nombre, created_at
            FROM registros
            WHERE id_registro = ?
        """, (int(id_str),))
        row = cursor.fetchone()

    if not row:
        cursor.execute("""
            SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie,
                   unidad, categoria, respuestas, obs, idpdf, foto_1, foto_2, foto_3, foto_4,
                   firma_data, firma_nombre, created_at
            FROM registros
            WHERE idpdf = ? OR id_registro = ?
        """, (id_str, id_str))
        row = cursor.fetchone()

    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Chequeo no encontrado")

    try:
        record = dict(row)
        pdf_bytes = generate_chequeo_pdf(record)
        disposition = "attachment" if download else "inline"
        id_clean = re.sub(r'[^0-9]', '', str(record.get('id_registro') or '1'))
        raw_serie = str(record.get('serie') or 'SN').strip()
        serie_clean = re.sub(r'[^a-zA-Z0-9_\-]', '_', raw_serie).strip('_') or 'SN'
        filename = f"Chequeo_EEMM_{id_clean}_{serie_clean}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"Error generando PDF para chequeo #{id_or_folio}: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar PDF: {str(e)}")

# ============================================================================
# ENDPOINTS: REVISIONES CONSOLIDADAS POR SERVICIO CLÍNICO
# ============================================================================

@app.post("/api/revisiones-servicio")
def create_revision_servicio(data: ServicioRevisionCreate):
    """Guarda una revisión general consolidada por servicio clínico y sus equipos asociados."""
    conn = get_db()
    cursor = conn.cursor()

    raw_folio = str(data.folio).strip() if data.folio else ""
    numeric_folio = re.sub(r'[^0-9]', '', raw_folio)
    folio = numeric_folio if numeric_folio else datetime.now().strftime("%Y%m%d%H%M%S")

    firma_ruta = ""
    if data.firma:
        firma_ruta = save_base64_image(data.firma, "firma_servicio")

    equipos_list = data.equipos or []
    total_equipos = len(equipos_list)

    # Procesar y normalizar fotos de equipos si vienen en base64
    processed_equipos = []
    for eq_idx, eq in enumerate(equipos_list):
        eq_copy = dict(eq)
        raw_fotos = eq.get("fotos") or []
        saved_fotos = []
        for f_idx, f_item in enumerate(raw_fotos):
            if f_item and isinstance(f_item, str) and f_item.startswith("data:image"):
                foto_path = save_base64_image(f_item, f"servicio_{folio}_eq_{eq_idx+1}_{f_idx+1}")
                saved_fotos.append(foto_path or f_item)
            elif f_item:
                saved_fotos.append(f_item)
        eq_copy["fotos"] = saved_fotos
        processed_equipos.append(eq_copy)

    # Resumen de estados
    op_count = sum(1 for e in processed_equipos if "operativ" in str(e.get("estado", "")).lower() and "no" not in str(e.get("estado", "")).lower() and "fuera" not in str(e.get("estado", "")).lower())
    maint_count = sum(1 for e in processed_equipos if "manten" in str(e.get("estado", "")).lower() or "espera" in str(e.get("estado", "")).lower())
    resumen = data.resumen_estados or f"{op_count} Operativos" + (f", {maint_count} En Mantención" if maint_count else "")

    equipos_json = json.dumps(processed_equipos, ensure_ascii=False)

    fecha_efectiva = data.fecha if (data.fecha and str(data.fecha).strip()) else datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    tecnico_nombre = data.usuario or data.tecnico or "Técnico EEMM"
    total_equipos = len(processed_equipos) or (data.total_equipos or 0)

    # Si ya existe un registro con este folio (reintento o sincronización offline), actualizarlo
    cursor.execute("SELECT id_revision, firma_data FROM revisiones_servicio WHERE folio = ?", (folio,))
    existing = cursor.fetchone()

    if existing:
        existing_id, existing_firma = existing[0], existing[1]
        final_firma = firma_ruta or existing_firma or ""
        cursor.execute("""
            UPDATE revisiones_servicio SET
                unidad = ?, fecha = ?, usuario = ?, supervisor = ?, obs_general = ?,
                total_equipos = ?, resumen_estados = ?, equipos_json = ?, firma_data = ?, firma_nombre = ?
            WHERE id_revision = ?
        """, (
            data.unidad,
            fecha_efectiva,
            tecnico_nombre,
            data.supervisor or "Responsable del Servicio",
            data.obs_general or "",
            total_equipos,
            resumen,
            equipos_json,
            final_firma,
            data.firma_nombre or data.supervisor or tecnico_nombre or "",
            existing_id
        ))
        new_id = existing_id
    else:
        cursor.execute("""
            INSERT INTO revisiones_servicio (
                folio, unidad, fecha, usuario, supervisor, obs_general,
                total_equipos, resumen_estados, equipos_json, firma_data, firma_nombre
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, (
            folio,
            data.unidad,
            fecha_efectiva,
            tecnico_nombre,
            data.supervisor or "Responsable del Servicio",
            data.obs_general or "",
            total_equipos,
            resumen,
            equipos_json,
            firma_ruta,
            data.firma_nombre or data.supervisor or tecnico_nombre or ""
        ))
        new_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return {
        "status": "ok",
        "id_revision": new_id,
        "folio": folio,
        "message": f"Revisión general de {data.unidad} registrada exitosamente",
        "total_equipos": total_equipos
    }

@app.get("/api/revisiones-servicio")
def get_revisiones_servicio(
    unidad: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 50
):
    """Consulta el historial de revisiones generales consolidadas por servicio clínico."""
    conn = get_db()
    cursor = conn.cursor()

    conditions = []
    params = []

    if unidad and unidad.strip():
        conditions.append("LOWER(unidad) = LOWER(?)")
        params.append(unidad.strip())
    if q and q.strip():
        term = f"%{q.strip()}%"
        conditions.append("(folio LIKE ? OR usuario LIKE ? OR supervisor LIKE ? OR obs_general LIKE ?)")
        params.extend([term, term, term, term])

    where_clause = "WHERE " + " AND ".join(conditions) if conditions else ""
    query = f"""
        SELECT id_revision, folio, unidad, fecha, usuario, supervisor, obs_general,
               total_equipos, resumen_estados, equipos_json, firma_data, firma_nombre, created_at
        FROM revisiones_servicio
        {where_clause}
        ORDER BY id_revision DESC
        LIMIT ?
    """
    params.append(limit)
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    results = []
    for r in rows:
        d = dict(r)
        if d.get("equipos_json"):
            try:
                d["equipos"] = json.loads(d["equipos_json"])
            except Exception:
                d["equipos"] = []
        else:
            d["equipos"] = []
        results.append(d)

    return results

def _fetch_revision_servicio(cursor, id_or_folio: str):
    """Busca una revisión de servicio de forma flexible por ID primario o por Folio."""
    id_or_folio = str(id_or_folio).strip()
    row = None
    # 1. Si es numérico corto (<= 8 dígitos), intentar primero por id_revision
    if id_or_folio.isdigit() and len(id_or_folio) <= 8:
        cursor.execute("""
            SELECT id_revision, folio, unidad, fecha, usuario, supervisor, obs_general,
                   total_equipos, resumen_estados, equipos_json, firma_data, firma_nombre, created_at
            FROM revisiones_servicio
            WHERE id_revision = ?
        """, (int(id_or_folio),))
        row = cursor.fetchone()

    # 2. Buscar por folio exacto
    if not row:
        cursor.execute("""
            SELECT id_revision, folio, unidad, fecha, usuario, supervisor, obs_general,
                   total_equipos, resumen_estados, equipos_json, firma_data, firma_nombre, created_at
            FROM revisiones_servicio
            WHERE folio = ?
        """, (id_or_folio,))
        row = cursor.fetchone()

    # 3. Buscar extrayendo solo dígitos del folio o búsqueda flexible
    if not row:
        clean_folio = re.sub(r'[^0-9]', '', id_or_folio)
        if clean_folio:
            cursor.execute("""
                SELECT id_revision, folio, unidad, fecha, usuario, supervisor, obs_general,
                       total_equipos, resumen_estados, equipos_json, firma_data, firma_nombre, created_at
                FROM revisiones_servicio
                WHERE folio = ? OR folio LIKE ?
            """, (clean_folio, f"%{clean_folio}%"))
            row = cursor.fetchone()

    return row

@app.get("/api/revisiones-servicio/{id_or_folio}")
def get_revision_servicio_detail(id_or_folio: str):
    """Obtiene el detalle completo de una revisión de servicio por ID o por Folio."""
    conn = get_db()
    cursor = conn.cursor()
    row = _fetch_revision_servicio(cursor, id_or_folio)
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Revisión de servicio no encontrada")

    d = dict(row)
    if d.get("equipos_json"):
        try:
            d["equipos"] = json.loads(d["equipos_json"])
        except Exception:
            d["equipos"] = []
    else:
        d["equipos"] = []
    return d

@app.get("/api/revisiones-servicio/{id_or_folio}/pdf")
def get_revision_servicio_pdf(id_or_folio: str, download: bool = False):
    """Genera y descarga el reporte oficial en PDF de la revisión de servicio bajo demanda."""
    conn = get_db()
    cursor = conn.cursor()
    row = _fetch_revision_servicio(cursor, id_or_folio)
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Revisión de servicio no encontrada")

    try:
        record = dict(row)
        if record.get("equipos_json"):
            try:
                record["equipos"] = json.loads(record["equipos_json"])
            except Exception:
                record["equipos"] = []
        else:
            record["equipos"] = []

        pdf_bytes = generate_servicio_pdf(record)
        raw_folio = str(record.get("folio") or record.get("id_revision") or "REV").strip()
        folio_clean = re.sub(r'[^0-9]', '', raw_folio) or re.sub(r'[^a-zA-Z0-9_\-]', '_', raw_folio).strip('_')
        raw_unidad = str(record.get('unidad') or 'GENERAL').strip()
        unidad_clean = re.sub(r'[^a-zA-Z0-9_\-]', '_', raw_unidad).strip('_') or 'GENERAL'
        disposition = "attachment" if download else "inline"
        filename = f"Reporte_Servicio_{folio_clean}_{unidad_clean}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"Error generando PDF para revisión de servicio {id_or_folio}: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar PDF: {str(e)}")

@app.post("/api/revisiones-servicio/pdf-preview")
def preview_revision_servicio_pdf(data: dict = Body(...), download: bool = False):
    """Genera un PDF oficial de servicio directamente a partir del cuerpo JSON."""
    try:
        pdf_bytes = generate_servicio_pdf(data)
        raw_folio = str(data.get("folio") or data.get("batch_id") or "REV").strip()
        folio_clean = re.sub(r'[^0-9]', '', raw_folio) or re.sub(r'[^a-zA-Z0-9_\-]', '_', raw_folio).strip('_')
        raw_unidad = str(data.get('unidad') or 'GENERAL').strip()
        unidad_clean = re.sub(r'[^a-zA-Z0-9_\-]', '_', raw_unidad).strip('_') or 'GENERAL'
        disposition = "attachment" if download else "inline"
        filename = f"Reporte_Servicio_{folio_clean}_{unidad_clean}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"Error generando PDF preview: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar PDF: {str(e)}")

# Métricas para Dashboard del Proyecto y Panel de Administrador
@app.get("/api/stats")
def get_stats():
    conn = get_db()
    cursor = conn.cursor()

    # Total equipos
    cursor.execute("SELECT COUNT(*) FROM equipos")
    total_equipos = cursor.fetchone()[0]

    # Equipos por estado
    cursor.execute("""
        SELECT estado, COUNT(*) as cant
        FROM equipos
        WHERE estado IS NOT NULL
        GROUP BY estado
    """)
    equipos_por_estado = {row["estado"]: row["cant"] for row in cursor.fetchall()}

    # Equipos por categoría (Top 8)
    cursor.execute("""
        SELECT categoria, COUNT(*) as cant
        FROM equipos
        WHERE categoria IS NOT NULL AND TRIM(categoria) != ''
        GROUP BY categoria
        ORDER BY cant DESC
        LIMIT 8
    """)
    equipos_por_categoria = [dict(row) for row in cursor.fetchall()]

    # Total chequeos individuales
    cursor.execute("SELECT COUNT(*) FROM registros")
    total_chequeos = cursor.fetchone()[0]

    # Total revisiones consolidadas por servicio
    total_revisiones_servicio = 0
    try:
        cursor.execute("SELECT COUNT(*) FROM revisiones_servicio")
        total_revisiones_servicio = cursor.fetchone()[0]
    except Exception:
        pass

    # Chequeos con fotos o firmas
    cursor.execute("SELECT COUNT(*) FROM registros WHERE foto_1 IS NOT NULL OR firma_data IS NOT NULL")
    chequeos_con_multimedia = cursor.fetchone()[0]

    # Total inventario
    cursor.execute("SELECT COUNT(*), SUM(cantidad) FROM inventario")
    inv_row = cursor.fetchone()
    total_cajas = inv_row[0] or 0
    total_unidades_stock = inv_row[1] or 0

    # Cajas con stock bajo / crítico
    cursor.execute("SELECT COUNT(*) FROM inventario WHERE estado = 'Stock Bajo' OR cantidad < 5")
    cajas_stock_bajo = cursor.fetchone()[0] or 0

    # Top unidades con más chequeos individuales
    cursor.execute("""
        SELECT unidad, COUNT(*) as cant
        FROM registros
        WHERE unidad IS NOT NULL AND TRIM(unidad) != ''
        GROUP BY unidad
        ORDER BY cant DESC
        LIMIT 6
    """)
    top_unidades = [dict(row) for row in cursor.fetchall()]

    # Chequeos por técnico
    cursor.execute("""
        SELECT usuario, COUNT(*) as cant
        FROM registros
        GROUP BY usuario
        ORDER BY cant DESC
    """)
    por_tecnico = [dict(row) for row in cursor.fetchall()]

    # Revisiones por servicio agrupadas
    top_servicios_rev = []
    try:
        cursor.execute("""
            SELECT unidad, COUNT(*) as cant, SUM(total_equipos) as total_equipos
            FROM revisiones_servicio
            WHERE unidad IS NOT NULL AND TRIM(unidad) != ''
            GROUP BY unidad
            ORDER BY cant DESC
            LIMIT 6
        """)
        top_servicios_rev = [dict(row) for row in cursor.fetchall()]
    except Exception:
        pass

    # Últimos chequeos individuales registrados
    cursor.execute("""
        SELECT id_registro, fecha, usuario, nombre_equipo, marca, modelo, serie, unidad
        FROM registros
        ORDER BY id_registro DESC
        LIMIT 6
    """)
    ultimos_chequeos = [dict(row) for row in cursor.fetchall()]

    # Últimas revisiones por servicio registradas
    ultimas_revisiones = []
    try:
        cursor.execute("""
            SELECT id_revision, folio, fecha, unidad, tecnico, supervisor, total_equipos
            FROM revisiones_servicio
            ORDER BY id_revision DESC
            LIMIT 6
        """)
        ultimas_revisiones = [dict(row) for row in cursor.fetchall()]
    except Exception:
        pass

    conn.close()

    return {
        "total_equipos": total_equipos,
        "equipos_por_estado": equipos_por_estado,
        "equipos_por_categoria": equipos_por_categoria,
        "total_chequeos": total_chequeos,
        "total_revisiones_servicio": total_revisiones_servicio,
        "chequeos_con_multimedia": chequeos_con_multimedia,
        "total_cajas_inventario": total_cajas,
        "total_unidades_stock": total_unidades_stock,
        "cajas_stock_bajo": cajas_stock_bajo,
        "top_unidades": top_unidades,
        "por_tecnico": por_tecnico,
        "top_servicios_rev": top_servicios_rev,
        "ultimos_chequeos": ultimos_chequeos,
        "ultimas_revisiones": ultimas_revisiones
    }

@app.get("/api/inventario")
def get_inventario(
    q: Optional[str] = None, 
    estanteria: Optional[str] = None,
    seccion: Optional[str] = None,
    estado: Optional[str] = None,
    limit: int = 500
):
    conn = get_db()
    cursor = conn.cursor()
    
    conditions = []
    params = []

    if q and q.strip():
        term = f"%{q.strip()}%"
        conditions.append("(nombre_caja LIKE ? OR id_caja LIKE ? OR barcode LIKE ? OR estanteria_id LIKE ?)")
        params.extend([term, term, term, term])

    if estanteria and estanteria.strip():
        conditions.append("estanteria_id = ?")
        params.append(estanteria.strip())

    if seccion and seccion.strip():
        conditions.append("seccion_id = ?")
        params.append(seccion.strip())

    if estado and estado.strip():
        conditions.append("estado = ?")
        params.append(estado.strip())

    sql = "SELECT id_caja, nombre_caja, cantidad, seccion_id, estanteria_id, barcode, finicio, ftermino, estado FROM inventario"
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += " ORDER BY estanteria_id ASC, seccion_id ASC, id_caja ASC LIMIT ?"
    params.append(limit)

    cursor.execute(sql, tuple(params))
    cajas = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return cajas

@app.get("/api/inventario/export/excel")
def export_inventario_excel(
    q: Optional[str] = None,
    estado: Optional[str] = None,
    estanteria: Optional[str] = None
):
    """Exportar inventario de bodega en formato Excel profesional (.xlsx)."""
    conn = get_db()
    cursor = conn.cursor()

    # Mapeo de identificadores de estantes a números amigables
    cursor.execute("""
        SELECT DISTINCT estanteria_id
        FROM inventario
        WHERE estanteria_id IS NOT NULL AND estanteria_id != ''
        ORDER BY estanteria_id ASC
    """)
    shelf_rows = cursor.fetchall()
    shelf_map = {}
    for idx, sr in enumerate(shelf_rows, start=1):
        shelf_map[sr["estanteria_id"]] = f"Estante #{idx}"

    # Construir filtros opcionales
    conditions = []
    params = []
    
    if q and q.strip():
        term = f"%{q.strip()}%"
        conditions.append("(nombre_caja LIKE ? OR barcode LIKE ? OR id_caja LIKE ?)")
        params.extend([term, term, term])
        
    if estado and estado.strip():
        conditions.append("estado = ?")
        params.append(estado.strip())
        
    if estanteria and estanteria.strip():
        conditions.append("estanteria_id = ?")
        params.append(estanteria.strip())

    sql = """
        SELECT id_caja, nombre_caja, cantidad, seccion_id, estanteria_id, barcode, finicio, ftermino, estado
        FROM inventario
    """
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += " ORDER BY estanteria_id ASC, seccion_id ASC, nombre_caja ASC;"

    cursor.execute(sql, params)
    items = cursor.fetchall()
    conn.close()

    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
        from openpyxl.utils import get_column_letter

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Inventario Bodega"
        ws.views.sheetView[0].showGridLines = True

        # Paleta y Estilos Visuales
        font_title = Font(name="Segoe UI", size=14, bold=True, color="1E3A8A")
        font_sub = Font(name="Segoe UI", size=9, italic=True, color="64748B")
        font_header = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
        fill_header = PatternFill(start_color="1E40AF", end_color="1E40AF", fill_type="solid")
        font_data = Font(name="Segoe UI", size=10)
        font_bold = Font(name="Segoe UI", size=10, bold=True)
        fill_zebra = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")

        fill_ok = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
        font_ok = Font(name="Segoe UI", size=9, bold=True, color="166534")

        fill_bajo = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
        font_bajo = Font(name="Segoe UI", size=9, bold=True, color="92400E")

        thin_side = Side(style="thin", color="CBD5E1")
        border_cell = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
        thick_top = Border(top=Side(style="medium", color="1E40AF"), bottom=Side(style="double", color="1E40AF"))

        # Encabezado corporativo
        ws.merge_cells("A1:J1")
        ws["A1"] = "HOSPITAL CLAUDIO VICUÑA - REPORTE GENERAL DE BODEGA E INSUMOS"
        ws["A1"].font = font_title
        ws["A1"].alignment = Alignment(vertical="center")

        ws.merge_cells("A2:J2")
        ws["A2"] = f"Generado el: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} | Total de cajas listadas: {len(items)}"
        ws["A2"].font = font_sub
        ws["A2"].alignment = Alignment(vertical="center")

        ws.row_dimensions[1].height = 24
        ws.row_dimensions[2].height = 18
        ws.row_dimensions[3].height = 6

        # Fila 4: Columnas
        headers = [
            ("ID Caja", 18),
            ("Descripción / Repuesto", 46),
            ("Stock (Un.)", 14),
            ("Estantería", 22),
            ("Nivel / Repisa", 24),
            ("Código Barra", 20),
            ("Estado", 16),
            ("Código Sección", 22),
            ("Fecha Registro", 20),
            ("Fecha Vencimiento", 20),
        ]

        header_row = 4
        ws.row_dimensions[header_row].height = 26

        for col_idx, (col_title, col_width) in enumerate(headers, start=1):
            cell = ws.cell(row=header_row, column=col_idx, value=col_title)
            cell.font = font_header
            cell.fill = fill_header
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.border = border_cell

        # Filas de datos
        total_unidades = 0
        current_row = 5

        for item in items:
            sec_id = item["seccion_id"] or ""
            repisa_num = 1
            if "_sec_" in sec_id:
                try:
                    repisa_num = int(sec_id.split("_sec_")[-1])
                except ValueError:
                    repisa_num = 1
            
            repisa_txt = f"Repisa {repisa_num}"
            if repisa_num == 1:
                repisa_txt += " (Superior)"
            elif repisa_num == 2:
                repisa_txt += " (Medio)"
            elif repisa_num == 3:
                repisa_txt += " (Inferior)"
            elif repisa_num == 4:
                repisa_txt += " (Base)"

            estante_txt = shelf_map.get(item["estanteria_id"], item["estanteria_id"] or "S/E")
            cant = int(item["cantidad"] or 0)
            total_unidades += cant
            is_bajo = (item["estado"] != "OK")

            ws.row_dimensions[current_row].height = 20
            is_even = (current_row % 2 == 0)
            row_fill = fill_zebra if is_even else PatternFill(fill_type=None)

            c1 = ws.cell(row=current_row, column=1, value=item["id_caja"])
            c1.alignment = Alignment(horizontal="center", vertical="center")

            c2 = ws.cell(row=current_row, column=2, value=item["nombre_caja"])
            c2.alignment = Alignment(horizontal="left", vertical="center")

            c3 = ws.cell(row=current_row, column=3, value=cant)
            c3.alignment = Alignment(horizontal="right", vertical="center")
            c3.number_format = "#,##0"

            c4 = ws.cell(row=current_row, column=4, value=estante_txt)
            c4.alignment = Alignment(horizontal="left", vertical="center")

            c5 = ws.cell(row=current_row, column=5, value=repisa_txt)
            c5.alignment = Alignment(horizontal="left", vertical="center")

            c6 = ws.cell(row=current_row, column=6, value=item["barcode"] or "S/C")
            c6.alignment = Alignment(horizontal="center", vertical="center")

            c7 = ws.cell(row=current_row, column=7, value="STOCK BAJO" if is_bajo else "OK")
            c7.alignment = Alignment(horizontal="center", vertical="center")
            c7.font = font_bajo if is_bajo else font_ok
            c7.fill = fill_bajo if is_bajo else fill_ok

            c8 = ws.cell(row=current_row, column=8, value=sec_id)
            c8.alignment = Alignment(horizontal="center", vertical="center")

            c9 = ws.cell(row=current_row, column=9, value=item["finicio"] or "-")
            c9.alignment = Alignment(horizontal="center", vertical="center")

            c10 = ws.cell(row=current_row, column=10, value=item["ftermino"] or "-")
            c10.alignment = Alignment(horizontal="center", vertical="center")

            for col_idx in range(1, 11):
                cell = ws.cell(row=current_row, column=col_idx)
                if col_idx != 7:
                    cell.font = font_data
                    if row_fill.fill_type:
                        cell.fill = row_fill
                cell.border = border_cell

            current_row += 1

        # Fila de Totales
        ws.row_dimensions[current_row].height = 24
        ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=2)
        total_label = ws.cell(row=current_row, column=1, value=f"TOTALES ({len(items)} cajas registradas)")
        total_label.font = font_bold
        total_label.alignment = Alignment(horizontal="right", vertical="center")
        total_label.border = thick_top

        c_tot = ws.cell(row=current_row, column=3, value=total_unidades)
        c_tot.font = font_bold
        c_tot.alignment = Alignment(horizontal="right", vertical="center")
        c_tot.number_format = "#,##0"
        c_tot.border = thick_top

        for c in range(4, 11):
            cell = ws.cell(row=current_row, column=c)
            cell.border = thick_top

        for col_idx, (_, col_width) in enumerate(headers, start=1):
            col_letter = get_column_letter(col_idx)
            ws.column_dimensions[col_letter].width = col_width

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        
        filename = f"Inventario_Bodega_EEMM_{datetime.now().strftime('%Y%m%d_%H%M')}.xlsx"
        return Response(
            content=output.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename=\"{filename}\"",
                "Cache-Control": "no-cache"
            }
        )

    except Exception as e:
        print("Error generando Excel con openpyxl, generando CSV fallback:", e)
        output = io.StringIO()
        output.write('\ufeff')
        writer = csv.writer(output, delimiter=';', quoting=csv.QUOTE_MINIMAL)
        writer.writerow(["ID Caja", "Descripción / Repuesto", "Stock (Un.)", "Estantería", "Nivel / Repisa", "Código Barra", "Estado", "Código Sección", "Fecha Inicio", "Fecha Término"])
        for it in items:
            sec_id = it["seccion_id"] or ""
            rep_n = sec_id.split("_sec_")[-1] if "_sec_" in sec_id else "1"
            writer.writerow([
                it["id_caja"],
                it["nombre_caja"],
                it["cantidad"],
                shelf_map.get(it["estanteria_id"], it["estanteria_id"]),
                f"Repisa {rep_n}",
                it["barcode"] or "S/C",
                it["estado"],
                sec_id,
                it["finicio"] or "",
                it["ftermino"] or ""
            ])
        filename = f"Inventario_Bodega_EEMM_{datetime.now().strftime('%Y%m%d_%H%M')}.csv"
        return Response(
            content=output.getvalue().encode('utf-8-sig'),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=\"{filename}\"",
                "Cache-Control": "no-cache"
            }
        )

@app.get("/api/inventario/estanterias")
def get_estanterias_summary():
    """Retorna los 16 estantes con sus métricas y repisas organizadas para la vista física."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT 
            estanteria_id, 
            seccion_id,
            COUNT(*) as total_cajas,
            SUM(cantidad) as total_stock,
            SUM(CASE WHEN estado != 'OK' THEN 1 ELSE 0 END) as stock_bajo
        FROM inventario
        GROUP BY estanteria_id, seccion_id
        ORDER BY estanteria_id ASC, seccion_id ASC
    """)
    rows = cursor.fetchall()
    conn.close()

    estantes_dict = {}
    idx = 1
    for r in rows:
        eid = r["estanteria_id"]
        if eid not in estantes_dict:
            estantes_dict[eid] = {
                "id_estanteria": eid,
                "numero": idx,
                "nombre": f"Estante #{idx}",
                "total_cajas": 0,
                "total_stock": 0,
                "stock_bajo": 0,
                "repisas": []
            }
            idx += 1

        sec_id = r["seccion_id"]
        # Extraer número de sección: p.ej. "shelf_..._sec_1" -> 1
        repisa_num = 1
        if "_sec_" in sec_id:
            try:
                repisa_num = int(sec_id.split("_sec_")[-1])
            except ValueError:
                repisa_num = 1

        repisa_nombre = f"Repisa {repisa_num}"
        if repisa_num == 1:
            repisa_nombre += " (Nivel Superior)"
        elif repisa_num == 2:
            repisa_nombre += " (Nivel Medio)"
        elif repisa_num == 3:
            repisa_nombre += " (Nivel Inferior)"
        elif repisa_num == 4:
            repisa_nombre += " (Nivel Base)"

        estantes_dict[eid]["total_cajas"] += r["total_cajas"]
        estantes_dict[eid]["total_stock"] += (r["total_stock"] or 0)
        estantes_dict[eid]["stock_bajo"] += (r["stock_bajo"] or 0)
        estantes_dict[eid]["repisas"].append({
            "seccion_id": sec_id,
            "repisa_num": repisa_num,
            "nombre": repisa_nombre,
            "cajas_count": r["total_cajas"],
            "stock_count": r["total_stock"] or 0
        })

    return list(estantes_dict.values())

class InsumoCreate(BaseModel):
    id_caja: Optional[str] = None
    nombre_caja: str
    cantidad: int = 0
    estanteria_id: str
    seccion_id: str
    barcode: Optional[str] = ""
    finicio: Optional[str] = None
    ftermino: Optional[str] = None
    estado: Optional[str] = "OK"

class InsumoUpdate(BaseModel):
    nombre_caja: Optional[str] = None
    cantidad: Optional[int] = None
    estanteria_id: Optional[str] = None
    seccion_id: Optional[str] = None
    barcode: Optional[str] = None
    finicio: Optional[str] = None
    ftermino: Optional[str] = None
    estado: Optional[str] = None

class InsumoIngreso(BaseModel):
    cantidad: int
    estado: Optional[str] = None

class InsumoDescuento(BaseModel):
    cantidad: int
    razon: str
    usuario: Optional[str] = None

@app.post("/api/inventario")
def create_insumo(item: InsumoCreate):
    conn = get_db()
    cursor = conn.cursor()
    
    # Generar id_caja si no se proporciona
    cid = item.id_caja.strip() if item.id_caja and item.id_caja.strip() else f"box_{int(datetime.now().timestamp() * 1000)}"
    
    cursor.execute("SELECT id_caja FROM inventario WHERE id_caja = ?", (cid,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail=f"Ya existe un insumo con el código {cid}")

    cursor.execute("""
        INSERT INTO inventario (id_caja, nombre_caja, cantidad, seccion_id, estanteria_id, barcode, finicio, ftermino, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        cid,
        item.nombre_caja.strip(),
        max(0, item.cantidad),
        item.seccion_id.strip(),
        item.estanteria_id.strip(),
        (item.barcode or "").strip(),
        item.finicio or datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        item.ftermino,
        item.estado or "OK"
    ))
    conn.commit()
    
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (cid,))
    row = cursor.fetchone()
    conn.close()
    return {"ok": True, "caja": dict(row)}

@app.put("/api/inventario/{id_caja}")
def update_insumo(id_caja: str, item: InsumoUpdate):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    curr = cursor.fetchone()
    if not curr:
        conn.close()
        raise HTTPException(status_code=404, detail="Insumo no encontrado")
    
    curr = dict(curr)
    nombre = item.nombre_caja.strip() if item.nombre_caja is not None else curr["nombre_caja"]
    cantidad = item.cantidad if item.cantidad is not None else curr["cantidad"]
    seccion = item.seccion_id.strip() if item.seccion_id is not None else curr["seccion_id"]
    estanteria = item.estanteria_id.strip() if item.estanteria_id is not None else curr["estanteria_id"]
    barcode = item.barcode.strip() if item.barcode is not None else curr["barcode"]
    estado = item.estado.strip() if item.estado is not None else curr["estado"]
    
    cursor.execute("""
        UPDATE inventario
        SET nombre_caja = ?, cantidad = ?, seccion_id = ?, estanteria_id = ?, barcode = ?, estado = ?
        WHERE id_caja = ?
    """, (nombre, max(0, cantidad), seccion, estanteria, barcode, estado, id_caja))
    conn.commit()
    
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    updated = cursor.fetchone()
    conn.close()
    return {"ok": True, "caja": dict(updated)}

@app.post("/api/inventario/{id_caja}/ingreso")
def ingresar_stock(id_caja: str, ingreso: InsumoIngreso):
    if ingreso.cantidad <= 0:
        raise HTTPException(status_code=400, detail="La cantidad a ingresar debe ser mayor a 0")
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    curr = cursor.fetchone()
    if not curr:
        conn.close()
        raise HTTPException(status_code=404, detail="Insumo no encontrado")
    
    curr_cant = curr["cantidad"] or 0
    nueva_cant = curr_cant + ingreso.cantidad
    nuevo_estado = ingreso.estado or ("OK" if nueva_cant >= 5 else curr["estado"])
    
    cursor.execute("""
        UPDATE inventario
        SET cantidad = ?, estado = ?
        WHERE id_caja = ?
    """, (nueva_cant, nuevo_estado, id_caja))
    conn.commit()
    
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    updated = cursor.fetchone()
    conn.close()
    return {"ok": True, "caja": dict(updated)}

@app.post("/api/inventario/{id_caja}/descuento")
def descontar_stock(id_caja: str, descuento: InsumoDescuento):
    if descuento.cantidad <= 0:
        raise HTTPException(status_code=400, detail="La cantidad a descontar debe ser mayor a 0")
    
    razon = (descuento.razon or "").strip()
    if not razon:
        raise HTTPException(status_code=400, detail="Debe indicar la razón o motivo del descuento")
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Garantizar que la tabla e índices existan siempre en la base de datos
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS inventario_movimientos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_caja TEXT NOT NULL,
        tipo TEXT NOT NULL DEFAULT 'DESCUENTO',
        cantidad INTEGER NOT NULL,
        razon TEXT NOT NULL,
        usuario TEXT,
        stock_anterior INTEGER,
        stock_nuevo INTEGER,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_inv_mov_caja ON inventario_movimientos(id_caja);")

    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    curr = cursor.fetchone()
    if not curr:
        conn.close()
        raise HTTPException(status_code=404, detail="Insumo no encontrado en bodega")
    
    curr_cant = curr["cantidad"] or 0
    if curr_cant < descuento.cantidad:
        conn.close()
        raise HTTPException(
            status_code=400,
            detail=f"Stock insuficiente. Stock actual: {curr_cant} un., solicitado a descontar: {descuento.cantidad} un."
        )
    
    nueva_cant = curr_cant - descuento.cantidad
    nuevo_estado = "Agotado" if nueva_cant == 0 else ("Stock Bajo" if nueva_cant < 5 else "OK")
    
    cursor.execute("""
        UPDATE inventario
        SET cantidad = ?, estado = ?
        WHERE id_caja = ?
    """, (nueva_cant, nuevo_estado, id_caja))
    
    usuario = (descuento.usuario or "Técnico EEMM").strip()
    cursor.execute("""
        INSERT INTO inventario_movimientos (id_caja, tipo, cantidad, razon, usuario, stock_anterior, stock_nuevo, fecha)
        VALUES (?, 'DESCUENTO', ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    """, (id_caja, descuento.cantidad, razon, usuario, curr_cant, nueva_cant))
    
    conn.commit()
    
    cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (id_caja,))
    updated = cursor.fetchone()
    conn.close()
    
    return {
        "ok": True,
        "caja": dict(updated),
        "descontado": descuento.cantidad,
        "razon": razon,
        "stock_anterior": curr_cant,
        "stock_nuevo": nueva_cant
    }

@app.get("/api/inventario/{id_caja}/movimientos")
def get_movimientos_insumo(id_caja: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS inventario_movimientos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_caja TEXT NOT NULL,
        tipo TEXT NOT NULL DEFAULT 'DESCUENTO',
        cantidad INTEGER NOT NULL,
        razon TEXT NOT NULL,
        usuario TEXT,
        stock_anterior INTEGER,
        stock_nuevo INTEGER,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("""
        SELECT id, id_caja, tipo, cantidad, razon, usuario, stock_anterior, stock_nuevo,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM inventario_movimientos
        WHERE id_caja = ?
        ORDER BY id DESC
        LIMIT 15
    """, (id_caja,))
    movs = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return movs

@app.delete("/api/inventario/{id_caja}")
def delete_insumo(id_caja: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id_caja, nombre_caja FROM inventario WHERE id_caja = ?", (id_caja,))
    curr = cursor.fetchone()
    if not curr:
        conn.close()
        raise HTTPException(status_code=404, detail="Insumo no encontrado")
    
    cursor.execute("DELETE FROM inventario WHERE id_caja = ?", (id_caja,))
    conn.commit()
    conn.close()
    return {"ok": True, "message": f"Insumo '{curr['nombre_caja']}' eliminado correctamente"}


# ==============================================================================
# MÓDULO ENTREGA DE ACCESORIOS E INSUMOS CLÍNICOS
# ==============================================================================

class EntregaItemDetail(BaseModel):
    id_caja: str
    nombre_accesorio: Optional[str] = None
    cantidad: int

class EntregaAccesorioCreate(BaseModel):
    nombre_receptor: str
    servicio: str
    items: Optional[List[EntregaItemDetail]] = None
    id_caja: Optional[str] = None
    cantidad: Optional[int] = None
    firma_data: Optional[str] = None
    observaciones: Optional[str] = None
    usuario_entrega: Optional[str] = None

@app.post("/api/entregas-accesorios")
def create_entrega_accesorio(item: EntregaAccesorioCreate):
    nombre_rec = (item.nombre_receptor or "").strip()
    if not nombre_rec:
        raise HTTPException(status_code=400, detail="Debe indicar el nombre de quien recibe el accesorio")
    
    servicio = (item.servicio or "").strip()
    if not servicio:
        raise HTTPException(status_code=400, detail="Debe indicar el servicio clínico de destino")
    
    # Normalizar lista de insumos a despachar (soporta entrega múltiple y retrocompatibilidad de un solo item)
    items_to_deliver = []
    if item.items and len(item.items) > 0:
        for it in item.items:
            c_id = (it.id_caja or "").strip()
            c_cant = it.cantidad
            if c_id and c_cant > 0:
                items_to_deliver.append({
                    "id_caja": c_id,
                    "nombre_accesorio": (it.nombre_accesorio or "").strip(),
                    "cantidad": int(c_cant)
                })
    elif item.id_caja and item.cantidad and item.cantidad > 0:
        items_to_deliver.append({
            "id_caja": item.id_caja.strip(),
            "nombre_accesorio": "",
            "cantidad": int(item.cantidad)
        })
    
    if not items_to_deliver:
        raise HTTPException(status_code=400, detail="Debe agregar al menos un insumo con cantidad válida")
    
    conn = get_db()
    cursor = conn.cursor()

    # Asegurar que existan las tablas requeridas
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS entregas_accesorios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE,
        nombre_receptor TEXT NOT NULL,
        servicio TEXT NOT NULL,
        id_caja TEXT NOT NULL,
        nombre_accesorio TEXT NOT NULL,
        cantidad INTEGER NOT NULL,
        usuario_entrega TEXT NOT NULL,
        firma_data TEXT,
        observaciones TEXT,
        items_json TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)
    try:
        cursor.execute("ALTER TABLE entregas_accesorios ADD COLUMN items_json TEXT;")
    except Exception:
        pass

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS inventario_movimientos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_caja TEXT NOT NULL,
        tipo TEXT NOT NULL DEFAULT 'DESCUENTO',
        cantidad INTEGER NOT NULL,
        razon TEXT NOT NULL,
        usuario TEXT,
        stock_anterior INTEGER,
        stock_nuevo INTEGER,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 1. Validar existencia y stock de TODOS los insumos antes de efectuar cambios
    for it in items_to_deliver:
        cursor.execute("SELECT id_caja, nombre_caja, cantidad FROM inventario WHERE id_caja = ?", (it["id_caja"],))
        caja_row = cursor.fetchone()
        if not caja_row:
            conn.close()
            raise HTTPException(status_code=404, detail=f"El accesorio con ID '{it['id_caja']}' no existe en bodega")
        
        stock_act = caja_row["cantidad"] or 0
        if not it["nombre_accesorio"]:
            it["nombre_accesorio"] = caja_row["nombre_caja"] or it["id_caja"]
        
        if stock_act < it["cantidad"]:
            conn.close()
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para '{caja_row['nombre_caja']}'. Stock disponible: {stock_act} un., solicitado: {it['cantidad']} un."
            )

    # 2. Descontar stock y registrar movimientos para cada insumo
    usuario_ent = (item.usuario_entrega or "Técnico EEMM").strip()
    obs_txt = (item.observaciones or "").strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa")
    total_unidades = 0
    resumen_items = []
    updated_cajas = []

    for it in items_to_deliver:
        cursor.execute("SELECT id_caja, nombre_caja, cantidad FROM inventario WHERE id_caja = ?", (it["id_caja"],))
        caja_row = cursor.fetchone()
        curr_cant = caja_row["cantidad"] or 0
        nueva_cant = curr_cant - it["cantidad"]
        nuevo_estado = "Agotado" if nueva_cant == 0 else ("Stock Bajo" if nueva_cant < 5 else "OK")

        cursor.execute("""
            UPDATE inventario
            SET cantidad = ?, estado = ?
            WHERE id_caja = ?
        """, (nueva_cant, nuevo_estado, it["id_caja"]))

        razon_mov = f"Entrega a {nombre_rec} ({servicio})"
        if obs_txt:
            razon_mov += f" - {obs_txt}"

        cursor.execute("""
            INSERT INTO inventario_movimientos (id_caja, tipo, cantidad, razon, usuario, stock_anterior, stock_nuevo, fecha)
            VALUES (?, 'ENTREGA', ?, ?, ?, ?, ?, datetime('now', 'localtime'))
        """, (it["id_caja"], it["cantidad"], razon_mov, usuario_ent, curr_cant, nueva_cant))

        total_unidades += it["cantidad"]
        resumen_items.append(f"{it['nombre_accesorio']} ({it['cantidad']} un.)")

        cursor.execute("SELECT * FROM inventario WHERE id_caja = ?", (it["id_caja"],))
        updated_cajas.append(dict(cursor.fetchone()))

    # 3. Generar folio oficial de entrega (ENT-YYYYMMDD-XXXX) sin colisión
    date_prefix = datetime.now().strftime("%Y%m%d")
    cursor.execute("SELECT COUNT(*) FROM entregas_accesorios WHERE date(fecha) = date('now', 'localtime')")
    seq = (cursor.fetchone()[0] or 0) + 1
    folio = f"ENT-{date_prefix}-{seq:04d}"
    while cursor.execute("SELECT 1 FROM entregas_accesorios WHERE folio = ?", (folio,)).fetchone():
        seq += 1
        folio = f"ENT-{date_prefix}-{seq:04d}"

    # 4. Formatear datos de cabecera y serializar items_json
    if len(items_to_deliver) == 1:
        id_caja_principal = items_to_deliver[0]["id_caja"]
        nombre_accesorio_desc = items_to_deliver[0]["nombre_accesorio"]
    else:
        id_caja_principal = ", ".join(it["id_caja"] for it in items_to_deliver)
        nombre_accesorio_desc = f"{len(items_to_deliver)} insumos: " + ", ".join(resumen_items)

    items_json_str = json.dumps(items_to_deliver, ensure_ascii=False)

    # 5. Insertar acta de entrega
    cursor.execute("""
        INSERT INTO entregas_accesorios (
            folio, nombre_receptor, servicio, id_caja, nombre_accesorio,
            cantidad, usuario_entrega, firma_data, observaciones, items_json, fecha
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    """, (
        folio,
        nombre_rec,
        servicio,
        id_caja_principal,
        nombre_accesorio_desc,
        total_unidades,
        usuario_ent,
        item.firma_data,
        obs_txt,
        items_json_str
    ))
    entrega_id = cursor.lastrowid
    conn.commit()

    # Obtener el registro creado
    cursor.execute("""
        SELECT id, folio, nombre_receptor, servicio, id_caja, nombre_accesorio,
               cantidad, usuario_entrega, firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_accesorios
        WHERE id = ?
    """, (entrega_id,))
    entrega_row = dict(cursor.fetchone())
    entrega_row["items"] = items_to_deliver
    conn.close()

    cant_desc = f"{total_unidades} unidades" if len(items_to_deliver) > 1 else f"{total_unidades} un."
    return {
        "ok": True,
        "entrega": entrega_row,
        "cajas": updated_cajas,
        "caja": updated_cajas[0] if updated_cajas else None,
        "message": f"Entrega {folio} ({len(items_to_deliver)} insumos, {cant_desc}) registrada exitosamente en bodega."
    }

@app.get("/api/entregas-accesorios")
def list_entregas_accesorios(
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 150
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS entregas_accesorios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE,
        nombre_receptor TEXT NOT NULL,
        servicio TEXT NOT NULL,
        id_caja TEXT NOT NULL,
        nombre_accesorio TEXT NOT NULL,
        cantidad INTEGER NOT NULL,
        usuario_entrega TEXT NOT NULL,
        firma_data TEXT,
        observaciones TEXT,
        items_json TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)

    clauses = []
    params = []

    if fecha_inicio and fecha_inicio.strip():
        clauses.append("date(fecha) >= date(?)")
        params.append(fecha_inicio.strip())

    if fecha_fin and fecha_fin.strip():
        clauses.append("date(fecha) <= date(?)")
        params.append(fecha_fin.strip())

    if q and q.strip():
        term = f"%{q.strip()}%"
        clauses.append("(folio LIKE ? OR nombre_receptor LIKE ? OR servicio LIKE ? OR nombre_accesorio LIKE ? OR usuario_entrega LIKE ?)")
        params.extend([term, term, term, term, term])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT id, folio, nombre_receptor, servicio, id_caja, nombre_accesorio,
               cantidad, usuario_entrega, firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_accesorios
        {where_sql}
        ORDER BY id DESC
        LIMIT ?
    """
    params.append(limit)
    cursor.execute(sql, tuple(params))
    rows = []
    for r in cursor.fetchall():
        d = dict(r)
        if d.get("items_json"):
            try:
                d["items"] = json.loads(d["items_json"])
            except Exception:
                d["items"] = []
        else:
            d["items"] = []
        rows.append(d)
    conn.close()
    return rows

@app.get("/api/entregas-accesorios/pdf")
def export_entregas_pdf(
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    q: Optional[str] = None,
    download: bool = False
):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS entregas_accesorios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE,
        nombre_receptor TEXT NOT NULL,
        servicio TEXT NOT NULL,
        id_caja TEXT NOT NULL,
        nombre_accesorio TEXT NOT NULL,
        cantidad INTEGER NOT NULL,
        usuario_entrega TEXT NOT NULL,
        firma_data TEXT,
        observaciones TEXT,
        items_json TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """)

    clauses = []
    params = []

    if fecha_inicio and fecha_inicio.strip():
        clauses.append("date(fecha) >= date(?)")
        params.append(fecha_inicio.strip())

    if fecha_fin and fecha_fin.strip():
        clauses.append("date(fecha) <= date(?)")
        params.append(fecha_fin.strip())

    if q and q.strip():
        term = f"%{q.strip()}%"
        clauses.append("(folio LIKE ? OR nombre_receptor LIKE ? OR servicio LIKE ? OR nombre_accesorio LIKE ? OR usuario_entrega LIKE ?)")
        params.extend([term, term, term, term, term])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT id, folio, nombre_receptor, servicio, id_caja, nombre_accesorio,
               cantidad, usuario_entrega, firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_accesorios
        {where_sql}
        ORDER BY fecha ASC, id ASC
    """
    cursor.execute(sql, tuple(params))
    entregas = []
    for r in cursor.fetchall():
        d = dict(r)
        if d.get("items_json"):
            try:
                d["items"] = json.loads(d["items_json"])
            except Exception:
                d["items"] = []
        else:
            d["items"] = []
        entregas.append(d)
    conn.close()

    try:
        pdf_bytes = generate_entregas_pdf(entregas, fecha_inicio, fecha_fin)
        disposition = "attachment" if download else "inline"
        
        f_ini = fecha_inicio or "inicio"
        f_fin = fecha_fin or datetime.now().strftime("%Y-%m-%d")
        filename = f"Reporte_Entregas_Accesorios_{f_ini}_{f_fin}.pdf"

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"[ERROR] Error generando PDF de entregas: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar el reporte PDF: {str(e)}")


def _resolve_tecnico_firma(cursor, tec_nom: str, user_id: Optional[int] = None) -> Optional[str]:
    """Busca la firma digital personal del técnico en perfiles por nombre/técnico/correo o user_id."""
    tec_clean = (tec_nom or "").strip()
    if tec_clean:
        cursor.execute("""
            SELECT firma FROM perfiles
            WHERE (tecnico = ? OR nombre = ? OR correo = ?) AND firma IS NOT NULL AND firma != ''
            LIMIT 1
        """, (tec_clean, tec_clean, tec_clean))
        f_row = cursor.fetchone()
        if f_row and f_row["firma"]:
            return f_row["firma"]

    if user_id:
        cursor.execute("SELECT firma FROM perfiles WHERE id = ? AND firma IS NOT NULL AND firma != '' LIMIT 1", (user_id,))
        f_row = cursor.fetchone()
        if f_row and f_row["firma"]:
            return f_row["firma"]
    return None


@app.get("/api/entregas-accesorios/{id_or_folio}/pdf")
def get_entrega_accesorio_pdf(id_or_folio: str, download: bool = False, user_id: Optional[int] = None):
    """Genera el acta PDF individual de una entrega de accesorios con el formato institucional de equipos."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, folio, nombre_receptor, servicio, id_caja, nombre_accesorio,
               cantidad, usuario_entrega, firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_accesorios
        WHERE id = ? OR folio = ?
        LIMIT 1
    """, (int(id_or_folio) if str(id_or_folio).isdigit() else -1, str(id_or_folio)))
    row = cursor.fetchone()

    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Acta de entrega de accesorio no encontrada")

    record = dict(row)
    parsed_items = []
    if record.get("items_json"):
        try:
            loaded = json.loads(record["items_json"])
            if isinstance(loaded, list):
                parsed_items = loaded
        except Exception:
            parsed_items = []

    if not parsed_items and (record.get("nombre_accesorio") or record.get("id_caja")):
        parsed_items = [{
            "id_caja": record.get("id_caja") or "",
            "nombre_accesorio": record.get("nombre_accesorio") or "",
            "cantidad": record.get("cantidad") or 1,
        }]

    # Mapa legible de estanterías (Estante #N)
    cursor.execute("SELECT DISTINCT estanteria_id FROM inventario WHERE estanteria_id IS NOT NULL ORDER BY estanteria_id ASC")
    est_map = {r["estanteria_id"]: f"Estante #{idx}" for idx, r in enumerate(cursor.fetchall(), 1)}

    # Enriquecer cada accesorio con ubicación legible en bodega y código de barras desde inventario
    for it in parsed_items:
        caja_id = (it.get("id_caja") or "").strip()
        if caja_id:
            cursor.execute(
                "SELECT estanteria_id, seccion_id, barcode, nombre_caja FROM inventario WHERE id_caja = ? LIMIT 1",
                (caja_id,)
            )
            inv_row = cursor.fetchone()
            if inv_row:
                raw_est = inv_row["estanteria_id"] or ""
                raw_sec = inv_row["seccion_id"] or ""
                est_label = est_map.get(raw_est, raw_est)
                sec_label = raw_sec
                if "_sec_" in raw_sec:
                    sec_part = raw_sec.split("_sec_")[-1]
                    if sec_part.isdigit():
                        sec_label = f"Repisa {sec_part}"
                it["estanteria_label"] = est_label
                it["seccion_label"] = sec_label
                it["ubicacion_bodega"] = " · ".join(p for p in [est_label, sec_label] if p) or "-"
                it.setdefault("barcode", inv_row["barcode"] or "")
                if not it.get("nombre_accesorio"):
                    it["nombre_accesorio"] = inv_row["nombre_caja"] or caja_id

    record["items"] = parsed_items
    firma_tec = _resolve_tecnico_firma(cursor, record.get("usuario_entrega") or "", user_id)
    if firma_tec:
        record["firma_tecnico"] = firma_tec
    conn.close()

    try:
        pdf_bytes = generate_entrega_accesorio_pdf(record)
        disposition = "attachment" if download else "inline"
        folio_clean = (record.get("folio") or f"ACC_{record.get('id')}").replace("/", "_")
        filename = f"Acta_Entrega_Accesorio_{folio_clean}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"[ERROR] Error generando PDF individual de entrega de accesorio: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar el acta PDF: {str(e)}")


# -------------------------------------------------------------
# MÓDULO ENTREGA Y RETIRO DE EQUIPOS MÉDICOS (ACTAS Y REPORTES PDF)
# -------------------------------------------------------------

class EntregaEquipoItemDetail(BaseModel):
    id_equipo: Optional[int] = None
    nombre_equipo: str
    marca: Optional[str] = None
    modelo: Optional[str] = None
    serie: Optional[str] = None
    inventario: Optional[str] = None
    anio_fabricacion: Optional[str] = None
    ubicacion: Optional[str] = None
    estado_equipo: Optional[str] = None
    estado: Optional[str] = None


class EntregaEquipoCreate(BaseModel):
    tipo_acta: Optional[str] = "ENTREGA"  # ENTREGA | RETIRO
    items: Optional[List[EntregaEquipoItemDetail]] = None
    id_equipo: Optional[int] = None
    nombre_equipo: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    serie: Optional[str] = None
    inventario: Optional[str] = None
    anio_fabricacion: Optional[str] = None
    servicio: str
    ubicacion: Optional[str] = None
    estado_equipo: Optional[str] = None
    estado: Optional[str] = None
    nombre_receptor: str
    usuario_entrega: Optional[str] = None
    firma_data: Optional[str] = None
    observaciones: Optional[str] = None


def _normalize_tipo_acta(raw_tipo: Optional[str], folio: Optional[str] = None) -> str:
    if raw_tipo and "retir" in raw_tipo.lower():
        return "RETIRO"
    if folio and str(folio).upper().startswith("RET-"):
        return "RETIRO"
    return "ENTREGA"


def _parse_entrega_equipo_row(row_dict: dict) -> dict:
    """Deserializa items_json en lista estructurada de equipos manteniendo retrocompatibilidad y normalizando ortografía."""
    tipo_acta = _normalize_tipo_acta(row_dict.get("tipo_acta"), row_dict.get("folio"))
    row_dict["tipo_acta"] = tipo_acta
    estado_global = (row_dict.get("estado_equipo") or "Operativo").strip()
    ubic_global = (row_dict.get("ubicacion") or row_dict.get("servicio") or "").strip()
    row_dict["estado_equipo"] = estado_global
    row_dict["ubicacion"] = ubic_global

    raw_items = row_dict.get("items_json")
    parsed = []
    if raw_items:
        try:
            loaded = json.loads(raw_items)
            if isinstance(loaded, list):
                parsed = loaded
        except Exception:
            parsed = []
    if not parsed and row_dict.get("nombre_equipo"):
        parsed = [{
            "nombre_equipo": row_dict.get("nombre_equipo") or "",
            "marca": row_dict.get("marca") or "",
            "modelo": row_dict.get("modelo") or "",
            "serie": row_dict.get("serie") or "",
            "inventario": row_dict.get("inventario") or "S/I",
            "anio_fabricacion": row_dict.get("anio_fabricacion") or "",
            "ubicacion": ubic_global,
            "estado_equipo": estado_global,
        }]

    # Corrección ortográfica automática (geringa -> jeringa) y normalización de estado/ubicación por ítem
    if row_dict.get("nombre_equipo"):
        row_dict["nombre_equipo"] = row_dict["nombre_equipo"].replace("geringa", "jeringa").replace("Geringa", "Jeringa")
    if row_dict.get("observaciones"):
        row_dict["observaciones"] = row_dict["observaciones"].replace("geringa", "jeringa").replace("Geringa", "Jeringa")
    for it in parsed:
        if it.get("nombre_equipo"):
            it["nombre_equipo"] = it["nombre_equipo"].replace("geringa", "jeringa").replace("Geringa", "Jeringa")
        if not it.get("ubicacion"):
            it["ubicacion"] = ubic_global
        if not it.get("estado_equipo"):
            it["estado_equipo"] = it.get("estado") or estado_global

    row_dict["items"] = parsed
    return row_dict


@app.post("/api/entregas-equipos")
def create_entrega_equipo(item: EntregaEquipoCreate):
    tipo_acta = _normalize_tipo_acta(item.tipo_acta)
    servicio = (item.servicio or "").strip()
    if not servicio:
        raise HTTPException(
            status_code=400,
            detail="Debe indicar el servicio clínico de origen" if tipo_acta == "RETIRO" else "Debe indicar el servicio clínico de destino"
        )

    nombre_rec = (item.nombre_receptor or "").strip()
    if not nombre_rec:
        raise HTTPException(
            status_code=400,
            detail="Debe indicar el nombre del funcionario que entrega el equipo" if tipo_acta == "RETIRO" else "Debe indicar el nombre de quien recibe el equipo"
        )

    estado_global = (item.estado_equipo or item.estado or "Operativo").strip()
    ubicacion_global = (item.ubicacion or "").strip() or servicio

    # Normalizar lista de equipos (soporta múltiples equipos o equipo único)
    items_to_deliver = []
    if item.items and len(item.items) > 0:
        for it in item.items:
            nom = (it.nombre_equipo or "").strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa")
            if not nom:
                continue
            ser = (it.serie or "").strip()
            inv_v = (it.inventario or ser or "S/I").strip()
            est_it = (it.estado_equipo or it.estado or estado_global).strip()
            ubi_it = (it.ubicacion or ubicacion_global).strip()
            items_to_deliver.append({
                "id_equipo": it.id_equipo,
                "nombre_equipo": nom,
                "marca": (it.marca or "").strip(),
                "modelo": (it.modelo or "").strip(),
                "serie": ser,
                "inventario": inv_v,
                "anio_fabricacion": (getattr(it, "anio_fabricacion", None) or "").strip(),
                "ubicacion": ubi_it,
                "estado_equipo": est_it
            })
    elif item.nombre_equipo and item.nombre_equipo.strip():
        ser = (item.serie or "").strip()
        inv_v = (item.inventario or ser or "S/I").strip()
        items_to_deliver.append({
            "id_equipo": item.id_equipo,
            "nombre_equipo": item.nombre_equipo.strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa"),
            "marca": (item.marca or "").strip(),
            "modelo": (item.modelo or "").strip(),
            "serie": ser,
            "inventario": inv_v,
            "anio_fabricacion": (getattr(item, "anio_fabricacion", None) or "").strip(),
            "ubicacion": ubicacion_global,
            "estado_equipo": estado_global
        })

    if not items_to_deliver:
        raise HTTPException(status_code=400, detail="Debe agregar al menos un equipo médico")

    if len(items_to_deliver) == 1:
        eq0 = items_to_deliver[0]
        nombre_eq = eq0["nombre_equipo"]
        marca = eq0["marca"]
        modelo = eq0["modelo"]
        serie = eq0["serie"]
        inv = eq0["inventario"]
        estado_global = eq0.get("estado_equipo") or estado_global
        ubicacion_global = eq0.get("ubicacion") or ubicacion_global
    else:
        nombre_eq = f"{len(items_to_deliver)} equipos: " + ", ".join(it["nombre_equipo"] for it in items_to_deliver)
        marcas_unicas = sorted(set(it["marca"] for it in items_to_deliver if it["marca"]))
        modelos_unicos = sorted(set(it["modelo"] for it in items_to_deliver if it["modelo"]))
        marca = ", ".join(marcas_unicas) if marcas_unicas else "Múltiples"
        modelo = ", ".join(modelos_unicos) if modelos_unicos else "Múltiples"
        serie = ", ".join(it["serie"] for it in items_to_deliver if it["serie"])
        inv = ", ".join(it["inventario"] for it in items_to_deliver if it["inventario"]) or "Varios"

    usuario_ent = (item.usuario_entrega or "Técnico EEMM").strip()
    obs_txt = (item.observaciones or "").strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa")

    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    _ensure_equipo_historial_table(cursor)

    date_prefix = datetime.now().strftime("%Y%m%d")
    folio_prefix = "RET-EQ" if tipo_acta == "RETIRO" else "ENT-EQ"
    cursor.execute(
        "SELECT COUNT(*) FROM entregas_equipos WHERE date(fecha) = date('now', 'localtime') AND COALESCE(tipo_acta, 'ENTREGA') = ?",
        (tipo_acta,)
    )
    seq = (cursor.fetchone()[0] or 0) + 1
    folio = f"{folio_prefix}-{date_prefix}-{seq:04d}"
    while cursor.execute("SELECT 1 FROM entregas_equipos WHERE folio = ?", (folio,)).fetchone():
        seq += 1
        folio = f"{folio_prefix}-{date_prefix}-{seq:04d}"

    items_json_str = json.dumps(items_to_deliver, ensure_ascii=False)
    cursor.execute("""
        INSERT INTO entregas_equipos (
            folio, tipo_acta, nombre_equipo, marca, modelo, serie, inventario,
            servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
            firma_data, observaciones, items_json, fecha
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    """, (
        folio,
        tipo_acta,
        nombre_eq,
        marca,
        modelo,
        serie,
        inv,
        servicio,
        ubicacion_global,
        estado_global,
        nombre_rec,
        usuario_ent,
        item.firma_data,
        obs_txt,
        items_json_str
    ))
    entrega_id = cursor.lastrowid

    # Sincronizar estado, ubicación e historial de cada equipo en el catálogo
    accion_txt = "Retiro de equipo desde" if tipo_acta == "RETIRO" else "Entrega de equipo a"
    for it in items_to_deliver:
        est_it = it.get("estado_equipo") or estado_global
        ubi_it = it.get("ubicacion") or ubicacion_global
        detalle_ev = f"{accion_txt} {servicio} (Ubicación: {ubi_it}, Estado: {est_it}). {obs_txt}".strip()
        _sync_equipo_estado_y_historial(
            cursor=cursor,
            item_dict=it,
            estado_nuevo=est_it,
            ubicacion_nueva=ubi_it,
            servicio=servicio,
            folio=folio,
            tipo_evento=tipo_acta,
            usuario=usuario_ent,
            detalle=detalle_ev,
            referencia_tipo="entrega_equipo",
            referencia_id=entrega_id
        )

    # Persistir id_equipo resuelto dentro de items_json
    cursor.execute(
        "UPDATE entregas_equipos SET items_json = ? WHERE id = ?",
        (json.dumps(items_to_deliver, ensure_ascii=False), entrega_id)
    )
    conn.commit()

    cursor.execute("""
        SELECT id, folio, COALESCE(tipo_acta, 'ENTREGA') as tipo_acta,
               nombre_equipo, marca, modelo, serie, inventario,
               servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
               firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_equipos
        WHERE id = ?
    """, (entrega_id,))
    entrega_row = _parse_entrega_equipo_row(dict(cursor.fetchone()))
    conn.close()
    return entrega_row


def _query_entregas_equipos_filtered(
    cursor,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    servicio: Optional[str] = None,
    q: Optional[str] = None,
    tipo_acta: Optional[str] = None,
    order_by: str = "id DESC",
    limit: Optional[int] = None
) -> List[dict]:
    """Consulta entregas y retiros de equipos aplicando filtros comunes sin duplicar SQL."""
    clauses = []
    params: List[Any] = []

    if fecha_inicio and fecha_inicio.strip():
        clauses.append("date(fecha) >= date(?)")
        params.append(fecha_inicio.strip())

    if fecha_fin and fecha_fin.strip():
        clauses.append("date(fecha) <= date(?)")
        params.append(fecha_fin.strip())

    if servicio and servicio.strip():
        clauses.append("servicio = ?")
        params.append(servicio.strip())

    if tipo_acta and tipo_acta.strip():
        clauses.append("UPPER(COALESCE(tipo_acta, 'ENTREGA')) = UPPER(?)")
        params.append(_normalize_tipo_acta(tipo_acta))

    if q and q.strip():
        term = f"%{q.strip()}%"
        clauses.append("""(
            folio LIKE ? OR nombre_equipo LIKE ? OR marca LIKE ? OR modelo LIKE ?
            OR serie LIKE ? OR inventario LIKE ? OR nombre_receptor LIKE ?
            OR usuario_entrega LIKE ? OR servicio LIKE ? OR COALESCE(ubicacion, '') LIKE ?
            OR COALESCE(estado_equipo, '') LIKE ? OR COALESCE(items_json, '') LIKE ?
        )""")
        params.extend([term] * 12)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    limit_sql = "LIMIT ?" if limit is not None else ""
    if limit is not None:
        params.append(limit)

    sql = f"""
        SELECT id, folio, COALESCE(tipo_acta, 'ENTREGA') as tipo_acta,
               nombre_equipo, marca, modelo, serie, inventario,
               servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
               firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_equipos
        {where_sql}
        ORDER BY {order_by}
        {limit_sql}
    """
    cursor.execute(sql, tuple(params))
    return [_parse_entrega_equipo_row(dict(r)) for r in cursor.fetchall()]


@app.get("/api/entregas-equipos")
def list_entregas_equipos(
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    servicio: Optional[str] = None,
    q: Optional[str] = None,
    tipo_acta: Optional[str] = None,
    limit: int = 200
):
    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    rows = _query_entregas_equipos_filtered(cursor, fecha_inicio, fecha_fin, servicio, q, tipo_acta, "id DESC", limit)
    conn.close()
    return rows


@app.get("/api/entregas-equipos/export/pdf")
def export_entregas_equipos_pdf(
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    servicio: Optional[str] = None,
    q: Optional[str] = None,
    tipo_acta: Optional[str] = None,
    download: bool = False
):
    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    entregas = _query_entregas_equipos_filtered(cursor, fecha_inicio, fecha_fin, servicio, q, tipo_acta, "fecha ASC, id ASC", None)
    conn.close()

    try:
        pdf_bytes = generate_entregas_equipos_consolidado_pdf(entregas, fecha_inicio, fecha_fin, servicio)
        disposition = "attachment" if download else "inline"
        
        f_ini = fecha_inicio or "inicio"
        f_fin = fecha_fin or datetime.now().strftime("%Y-%m-%d")
        srv_slug = f"_{servicio.replace(' ', '_')}" if servicio else ""
        filename = f"Reporte_Entregas_Retiros_Equipos{srv_slug}_{f_ini}_{f_fin}.pdf"

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"[ERROR] Error generando PDF consolidado de entregas/retiros de equipos: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar reporte consolidado PDF: {str(e)}")


@app.get("/api/entregas-equipos/{id}/pdf")
def get_entrega_equipo_pdf(id: int, download: bool = False, user_id: Optional[int] = None):
    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    cursor.execute("""
        SELECT id, folio, COALESCE(tipo_acta, 'ENTREGA') as tipo_acta,
               nombre_equipo, marca, modelo, serie, inventario,
               servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
               firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_equipos
        WHERE id = ?
    """, (id,))
    row = cursor.fetchone()

    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Acta de entrega/retiro de equipo no encontrada")
    
    record = _parse_entrega_equipo_row(dict(row))

    # Buscar firma personal del técnico en perfiles para estamparla en el acta oficial
    firma_encontrada = _resolve_tecnico_firma(cursor, record.get("usuario_entrega") or "", user_id)
    if firma_encontrada:
        record["firma_tecnico"] = firma_encontrada

    conn.close()

    try:
        pdf_bytes = generate_entrega_equipo_pdf(record)
        disposition = "attachment" if download else "inline"
        folio_clean = (record.get("folio") or f"EQ_{id}").replace('/', '_')
        prefix_file = "Acta_Retiro" if record.get("tipo_acta") == "RETIRO" else "Acta_Entrega"
        filename = f"{prefix_file}_{folio_clean}.pdf"

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        print(f"[ERROR] Error generando PDF de acta de equipo: {e}")
        raise HTTPException(status_code=500, detail=f"Error al generar el acta PDF: {str(e)}")


@app.delete("/api/entregas-equipos/{id}")
def delete_entrega_equipo(id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM entregas_equipos WHERE id = ?", (id,))
    if cursor.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Acta no encontrada")
    conn.commit()
    conn.close()
    return {"status": "ok", "message": "Acta eliminada correctamente"}


class EntregaEquipoUpdate(BaseModel):
    tipo_acta: Optional[str] = None
    nombre_equipo: Optional[str] = None
    marca: Optional[str] = None
    modelo: Optional[str] = None
    serie: Optional[str] = None
    inventario: Optional[str] = None
    servicio: Optional[str] = None
    ubicacion: Optional[str] = None
    estado_equipo: Optional[str] = None
    estado: Optional[str] = None
    nombre_receptor: Optional[str] = None
    usuario_entrega: Optional[str] = None
    observaciones: Optional[str] = None
    items: Optional[List[EntregaEquipoItemDetail]] = None


@app.put("/api/entregas-equipos/{id}")
def update_entrega_equipo(id: int, payload: EntregaEquipoUpdate):
    """Permite actualizar los datos o cambiar el estado/ubicación en un acta y sincronizarlo al historial del equipo."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    _ensure_equipo_historial_table(cursor)
    cursor.execute("SELECT * FROM entregas_equipos WHERE id = ?", (id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Acta no encontrada")

    existing = _parse_entrega_equipo_row(dict(row))
    updates = []
    params = []

    if payload.tipo_acta is not None:
        updates.append("tipo_acta = ?")
        params.append(_normalize_tipo_acta(payload.tipo_acta))

    if payload.nombre_equipo is not None:
        nom = payload.nombre_equipo.strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa")
        updates.append("nombre_equipo = ?")
        params.append(nom)

    if payload.marca is not None:
        updates.append("marca = ?")
        params.append(payload.marca.strip())

    if payload.modelo is not None:
        updates.append("modelo = ?")
        params.append(payload.modelo.strip())

    if payload.serie is not None:
        updates.append("serie = ?")
        params.append(payload.serie.strip())

    if payload.inventario is not None:
        updates.append("inventario = ?")
        params.append(payload.inventario.strip())

    new_servicio = payload.servicio.strip() if payload.servicio is not None else existing.get("servicio")
    if payload.servicio is not None:
        updates.append("servicio = ?")
        params.append(new_servicio)

    new_ubicacion = payload.ubicacion.strip() if payload.ubicacion is not None else existing.get("ubicacion")
    if payload.ubicacion is not None:
        updates.append("ubicacion = ?")
        params.append(new_ubicacion)

    raw_estado_upd = payload.estado_equipo if payload.estado_equipo is not None else payload.estado
    new_estado = raw_estado_upd.strip() if raw_estado_upd is not None else existing.get("estado_equipo")
    if raw_estado_upd is not None:
        updates.append("estado_equipo = ?")
        params.append(new_estado)

    if payload.nombre_receptor is not None:
        updates.append("nombre_receptor = ?")
        params.append(payload.nombre_receptor.strip())

    usuario_upd = payload.usuario_entrega.strip() if payload.usuario_entrega is not None else (existing.get("usuario_entrega") or "Técnico EEMM")
    if payload.usuario_entrega is not None:
        updates.append("usuario_entrega = ?")
        params.append(usuario_upd)

    if payload.observaciones is not None:
        obs = payload.observaciones.strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa")
        updates.append("observaciones = ?")
        params.append(obs)

    clean_items = None
    if payload.items is not None:
        clean_items = []
        for it in payload.items:
            clean_items.append({
                "id_equipo": it.id_equipo,
                "nombre_equipo": (it.nombre_equipo or "").strip().replace("geringa", "jeringa").replace("Geringa", "Jeringa"),
                "marca": (it.marca or "").strip(),
                "modelo": (it.modelo or "").strip(),
                "serie": (it.serie or "").strip(),
                "inventario": (it.inventario or "").strip(),
                "anio_fabricacion": (getattr(it, "anio_fabricacion", None) or "").strip(),
                "ubicacion": (it.ubicacion or new_ubicacion or "").strip(),
                "estado_equipo": (it.estado_equipo or it.estado or new_estado or "Operativo").strip(),
            })
        updates.append("items_json = ?")
        params.append(json.dumps(clean_items, ensure_ascii=False))
    elif raw_estado_upd is not None or payload.ubicacion is not None or payload.servicio is not None:
        # Propagar cambio de estado / ubicación del acta a sus ítems si no se reenvió items
        clean_items = []
        for it in (existing.get("items") or []):
            it_copy = dict(it)
            if raw_estado_upd is not None:
                it_copy["estado_equipo"] = new_estado
            if payload.ubicacion is not None:
                it_copy["ubicacion"] = new_ubicacion
            elif payload.servicio is not None and not it_copy.get("ubicacion"):
                it_copy["ubicacion"] = new_servicio
            clean_items.append(it_copy)
        updates.append("items_json = ?")
        params.append(json.dumps(clean_items, ensure_ascii=False))

    if updates:
        params.append(id)
        cursor.execute(f"UPDATE entregas_equipos SET {', '.join(updates)} WHERE id = ?", params)

        # Si cambió el estado, ubicación o servicio en el acta, sincronizar al equipo y registrar en equipo_historial
        estado_cambio = raw_estado_upd is not None and (new_estado != existing.get("estado_equipo"))
        ubic_cambio = (payload.ubicacion is not None and new_ubicacion != existing.get("ubicacion")) or (payload.servicio is not None and new_servicio != existing.get("servicio"))
        if estado_cambio or ubic_cambio or payload.items is not None:
            folio_acta = existing.get("folio") or f"ACTA-{id}"
            items_to_sync = clean_items if clean_items is not None else (existing.get("items") or [])
            for it in items_to_sync:
                est_it = it.get("estado_equipo") or new_estado
                ubi_it = it.get("ubicacion") or new_ubicacion or new_servicio
                _sync_equipo_estado_y_historial(
                    cursor=cursor,
                    item_dict=it,
                    estado_nuevo=est_it,
                    ubicacion_nueva=ubi_it,
                    servicio=new_servicio,
                    folio=folio_acta,
                    tipo_evento="CAMBIO_ESTADO_ACTA",
                    usuario=usuario_upd,
                    detalle=f"Actualización en acta {folio_acta}: Estado '{est_it}', Ubicación '{ubi_it}'.",
                    referencia_tipo="entrega_equipo",
                    referencia_id=id
                )
        conn.commit()

    cursor.execute("""
        SELECT id, folio, COALESCE(tipo_acta, 'ENTREGA') as tipo_acta,
               nombre_equipo, marca, modelo, serie, inventario,
               servicio, ubicacion, estado_equipo, nombre_receptor, usuario_entrega,
               firma_data, observaciones, items_json,
               strftime('%d/%m/%Y %H:%M', fecha) as fecha_fmt, fecha
        FROM entregas_equipos
        WHERE id = ?
    """, (id,))
    updated_row = _parse_entrega_equipo_row(dict(cursor.fetchone()))
    conn.close()
    return {"status": "ok", "message": "Acta actualizada correctamente", "acta": updated_row}


@app.api_route("/api/entregas-equipos/fix-typos", methods=["GET", "POST"])
def fix_entregas_equipos_typos():
    """Corrige automáticamente erratas conocidas (e.g. geringa -> jeringa) en todas las tablas."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_entregas_equipos_table(cursor)
    cursor.execute("""
        UPDATE entregas_equipos
        SET nombre_equipo = REPLACE(REPLACE(nombre_equipo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
            items_json = REPLACE(REPLACE(items_json, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
        WHERE nombre_equipo LIKE '%geringa%' OR items_json LIKE '%geringa%'
    """)
    aff_ent = cursor.rowcount

    cursor.execute("""
        UPDATE equipos
        SET nombre = REPLACE(REPLACE(nombre, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
            modelo = REPLACE(REPLACE(modelo, 'geringa', 'jeringa'), 'Geringa', 'Jeringa'),
            detalles = REPLACE(REPLACE(detalles, 'geringa', 'jeringa'), 'Geringa', 'Jeringa')
        WHERE nombre LIKE '%geringa%' OR modelo LIKE '%geringa%' OR detalles LIKE '%geringa%'
    """)
    aff_eq = cursor.rowcount
    conn.commit()
    conn.close()
    return {
        "status": "ok",
        "message": "Erratas ortográficas corregidas exitosamente (geringa -> jeringa)",
        "affected_entregas": aff_ent,
        "affected_equipos": aff_eq
    }


# ==============================================================================
# MÓDULO: TAREAS DIARIAS POR TÉCNICO (BORRADOR EDITABLE, CIERRE DIARIO Y PDFs)
# ==============================================================================
class TareaDiariaItemCreate(BaseModel):
    tecnico: str
    fecha: Optional[str] = None
    hora: Optional[str] = None       # Hora de inicio
    hora_fin: Optional[str] = None   # Hora de término (opcional al iniciar)
    servicio: str
    tipo_tarea: Optional[str] = "Mantención Correctiva"
    equipo: Optional[str] = None
    descripcion: str
    estado_tarea: Optional[str] = None  # Si es None: 'En Proceso' si no hay hora_fin, 'Completada' si hay hora_fin


class TareaDiariaItemUpdate(BaseModel):
    hora: Optional[str] = None
    hora_fin: Optional[str] = None
    servicio: str
    tipo_tarea: Optional[str] = "Mantención Correctiva"
    equipo: Optional[str] = None
    descripcion: str
    estado_tarea: Optional[str] = None


class TareaDiariaTerminar(BaseModel):
    hora_fin: Optional[str] = None
    hora: Optional[str] = None
    hora_inicio: Optional[str] = None
    estado_tarea: Optional[str] = "Completada"
    nota_resolucion: Optional[str] = None
    tecnico_resuelve: Optional[str] = None


class TareaDiariaObsUpdate(BaseModel):
    tecnico: str
    fecha: Optional[str] = None
    observaciones_generales: Optional[str] = ""


class TareaDiariaFinalizar(BaseModel):
    tecnico: str
    fecha: Optional[str] = None
    observaciones_generales: Optional[str] = None


def _norm_fecha_tarea(fecha_val: Optional[str]) -> str:
    """Normaliza la fecha a formato YYYY-MM-DD (por defecto hoy local)."""
    f = (fecha_val or "").strip()
    if f:
        return f[:10]
    return datetime.now().strftime("%Y-%m-%d")


def _fetch_reporte_completo(cursor, reporte_id: int) -> Optional[dict]:
    """Obtiene cabecera del reporte diario junto con su listado ordenado de tareas."""
    cursor.execute("""
        SELECT id, folio, tecnico, fecha,
               strftime('%d/%m/%Y', fecha) as fecha_fmt,
               estado, observaciones_generales,
               strftime('%d/%m/%Y %H:%M', fecha_cierre) as fecha_cierre_fmt,
               fecha_cierre, created_at, updated_at
        FROM tareas_diarias_reportes
        WHERE id = ?
    """, (reporte_id,))
    row = cursor.fetchone()
    if not row:
        return None
    rep = dict(row)
    cursor.execute("""
        SELECT id, reporte_id, hora, hora_fin, servicio, tipo_tarea, equipo, descripcion, estado_tarea,
               fecha_resolucion,
               strftime('%d/%m/%Y %H:%M', fecha_resolucion) as fecha_resolucion_fmt,
               resuelta_por, nota_resolucion,
               strftime('%d/%m/%Y %H:%M', created_at) as created_fmt
        FROM tareas_diarias_items
        WHERE reporte_id = ?
        ORDER BY COALESCE(hora, '00:00') ASC, id ASC
    """, (reporte_id,))
    rep["items"] = [dict(it) for it in cursor.fetchall()]
    return rep


def _get_or_create_draft_reporte(cursor, tecnico: str, fecha: str) -> dict:
    """Obtiene o inicializa un reporte diario en estado BORRADOR para (tecnico, fecha)."""
    cursor.execute(
        "SELECT id, estado FROM tareas_diarias_reportes WHERE tecnico = ? AND fecha = ?",
        (tecnico, fecha)
    )
    row = cursor.fetchone()
    if row:
        return dict(row)
    cursor.execute("""
        INSERT INTO tareas_diarias_reportes (tecnico, fecha, estado, created_at, updated_at)
        VALUES (?, ?, 'BORRADOR', datetime('now', 'localtime'), datetime('now', 'localtime'))
    """, (tecnico, fecha))
    return {"id": cursor.lastrowid, "estado": "BORRADOR"}


def _query_reportes_con_items(cursor, fecha_inicio: str, fecha_fin: str, tecnico: Optional[str] = None) -> List[dict]:
    """Consulta reportes diarios en un rango de fechas con sus tareas para exportación o historial."""
    clauses = ["date(fecha) >= date(?)", "date(fecha) <= date(?)"]
    params: List[Any] = [fecha_inicio, fecha_fin]
    if tecnico and tecnico.strip() and tecnico.strip().upper() != "TODOS":
        clauses.append("tecnico = ?")
        params.append(tecnico.strip())

    where_sql = " AND ".join(clauses)
    cursor.execute(f"""
        SELECT id, folio, tecnico, fecha,
               strftime('%d/%m/%Y', fecha) as fecha_fmt,
               estado, observaciones_generales,
               strftime('%d/%m/%Y %H:%M', fecha_cierre) as fecha_cierre_fmt,
               fecha_cierre
        FROM tareas_diarias_reportes
        WHERE {where_sql}
        ORDER BY fecha ASC, tecnico ASC, id ASC
    """, tuple(params))
    reportes = [dict(r) for r in cursor.fetchall()]
    for rep in reportes:
        cursor.execute("""
            SELECT id, reporte_id, hora, hora_fin, servicio, tipo_tarea, equipo, descripcion, estado_tarea
            FROM tareas_diarias_items
            WHERE reporte_id = ?
            ORDER BY COALESCE(hora, '00:00') ASC, id ASC
        """, (rep["id"],))
        rep["items"] = [dict(it) for it in cursor.fetchall()]
    return reportes


@app.get("/api/tareas-diarias/tecnicos")
def list_tecnicos_tareas():
    """Retorna listado unificado de técnicos para filtros y generación de reportes."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    nombres = []
    seen = set()

    for q_sql in [
        "SELECT DISTINCT COALESCE(NULLIF(TRIM(tecnico), ''), TRIM(nombre)) as nom FROM perfiles ORDER BY nom ASC",
        "SELECT DISTINCT TRIM(tecnico) as nom FROM tareas_diarias_reportes ORDER BY nom ASC"
    ]:
        cursor.execute(q_sql)
        for r in cursor.fetchall():
            val = (r[0] or "").strip()
            if val and val.lower() not in seen:
                seen.add(val.lower())
                nombres.append(val)

    conn.close()
    return sorted(nombres, key=lambda x: x.lower())


@app.get("/api/tareas-diarias/actual")
def get_tarea_diaria_actual(tecnico: str, fecha: Optional[str] = None):
    """Obtiene el reporte activo (BORRADOR o FINALIZADO) de un técnico para una fecha."""
    tec = (tecnico or "").strip()
    if not tec:
        raise HTTPException(status_code=400, detail="Debe especificar el técnico")
    fecha_norm = _norm_fecha_tarea(fecha)

    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    cursor.execute(
        "SELECT id FROM tareas_diarias_reportes WHERE tecnico = ? AND fecha = ?",
        (tec, fecha_norm)
    )
    row = cursor.fetchone()
    if row:
        rep = _fetch_reporte_completo(cursor, row[0])
        conn.close()
        return rep

    conn.close()
    return {
        "id": None,
        "folio": None,
        "tecnico": tec,
        "fecha": fecha_norm,
        "fecha_fmt": datetime.strptime(fecha_norm, "%Y-%m-%d").strftime("%d/%m/%Y") if len(fecha_norm) == 10 else fecha_norm,
        "estado": "BORRADOR",
        "observaciones_generales": "",
        "fecha_cierre_fmt": None,
        "items": []
    }


@app.post("/api/tareas-diarias/items")
def add_tarea_diaria_item(item: TareaDiariaItemCreate):
    """Agrega una tarea/trabajo al borrador diario del técnico (solo si no está finalizado)."""
    tec = (item.tecnico or "").strip()
    serv = (item.servicio or "").strip()
    desc = (item.descripcion or "").strip()
    if not tec:
        raise HTTPException(status_code=400, detail="Debe indicar el nombre del técnico")
    if not serv:
        raise HTTPException(status_code=400, detail="Debe seleccionar el servicio clínico o área")
    if not desc:
        raise HTTPException(status_code=400, detail="Debe describir el trabajo o tarea realizada")

    fecha_norm = _norm_fecha_tarea(item.fecha)
    hora_val = (item.hora or datetime.now().strftime("%H:%M")).strip()
    hora_fin_val = (item.hora_fin or "").strip() or None
    tipo_val = (item.tipo_tarea or "Mantención Correctiva").strip()
    eq_val = (item.equipo or "").strip()

    # Si no se indica hora_fin y no se especifica explícitamente estado, queda automáticamente 'En Proceso'
    if item.estado_tarea and item.estado_tarea.strip():
        est_val = item.estado_tarea.strip()
    else:
        est_val = "Completada" if hora_fin_val else "En Proceso"

    if hora_fin_val and est_val.lower() == "en proceso":
        est_val = "Completada"

    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    rep = _get_or_create_draft_reporte(cursor, tec, fecha_norm)

    if rep["estado"] == "FINALIZADO":
        conn.close()
        raise HTTPException(
            status_code=400,
            detail="El reporte diario para esta fecha ya fue finalizado y no permite agregar más tareas."
        )

    fecha_res_expr = "datetime('now', 'localtime')" if est_val.lower() == "completada" else "NULL"
    resuelta_por_val = tec if est_val.lower() == "completada" else None

    cursor.execute(f"""
        INSERT INTO tareas_diarias_items (
            reporte_id, hora, hora_fin, servicio, tipo_tarea, equipo, descripcion, estado_tarea,
            fecha_resolucion, resuelta_por, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, {fecha_res_expr}, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
    """, (rep["id"], hora_val, hora_fin_val, serv, tipo_val, eq_val, desc, est_val, resuelta_por_val))

    cursor.execute(
        "UPDATE tareas_diarias_reportes SET updated_at = datetime('now', 'localtime') WHERE id = ?",
        (rep["id"],)
    )
    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, rep["id"])
    conn.close()
    return full_rep


@app.put("/api/tareas-diarias/items/{item_id}")
def update_tarea_diaria_item(item_id: int, item: TareaDiariaItemUpdate):
    """Edita una tarea existente mientras el reporte diario permanezca en estado BORRADOR."""
    serv = (item.servicio or "").strip()
    desc = (item.descripcion or "").strip()
    if not serv or not desc:
        raise HTTPException(status_code=400, detail="El servicio clínico y la descripción son obligatorios")

    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    cursor.execute("""
        SELECT ti.reporte_id, tr.estado
        FROM tareas_diarias_items ti
        JOIN tareas_diarias_reportes tr ON tr.id = ti.reporte_id
        WHERE ti.id = ?
    """, (item_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    reporte_id, estado_rep = row[0], row[1]
    if estado_rep == "FINALIZADO":
        conn.close()
        raise HTTPException(status_code=400, detail="El reporte diario ya fue realizado y está bloqueado para edición.")

    hora_fin_val = (item.hora_fin or "").strip() or None
    if item.estado_tarea and item.estado_tarea.strip():
        new_est = item.estado_tarea.strip()
    else:
        new_est = "Completada" if hora_fin_val else "En Proceso"

    if hora_fin_val and new_est.lower() == "en proceso":
        new_est = "Completada"

    fecha_res_sql = "COALESCE(fecha_resolucion, datetime('now', 'localtime'))" if new_est.lower() == "completada" else "NULL"

    cursor.execute(f"""
        UPDATE tareas_diarias_items
        SET hora = ?, hora_fin = ?, servicio = ?, tipo_tarea = ?, equipo = ?, descripcion = ?, estado_tarea = ?,
            fecha_resolucion = {fecha_res_sql},
            updated_at = datetime('now', 'localtime')
        WHERE id = ?
    """, (
        (item.hora or "").strip() or None,
        hora_fin_val,
        serv,
        (item.tipo_tarea or "Mantención Correctiva").strip(),
        (item.equipo or "").strip(),
        desc,
        new_est,
        item_id
    ))
    cursor.execute(
        "UPDATE tareas_diarias_reportes SET updated_at = datetime('now', 'localtime') WHERE id = ?",
        (reporte_id,)
    )
    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, reporte_id)
    conn.close()
    return full_rep


@app.post("/api/tareas-diarias/items/{item_id}/terminar")
def terminar_tarea_diaria_item(item_id: int, payload: TareaDiariaTerminar):
    """Establece la hora de término de una tarea en proceso y la marca como completada."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    cursor.execute("""
        SELECT ti.reporte_id, ti.hora, ti.estado_tarea, tr.estado, tr.tecnico
        FROM tareas_diarias_items ti
        JOIN tareas_diarias_reportes tr ON tr.id = ti.reporte_id
        WHERE ti.id = ?
    """, (item_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    reporte_id, hora_orig, est_orig, estado_rep, tec = row[0], row[1], row[2], row[3], row[4]
    if estado_rep == "FINALIZADO":
        conn.close()
        raise HTTPException(status_code=400, detail="El reporte diario ya fue realizado y no permite modificar tareas.")

    hora_inicio = (payload.hora or payload.hora_inicio or hora_orig or datetime.now().strftime("%H:%M")).strip()
    hora_fin = (payload.hora_fin or datetime.now().strftime("%H:%M")).strip()
    new_est = (payload.estado_tarea or "Completada").strip()
    nota = (payload.nota_resolucion or "").strip()
    quien = (payload.tecnico_resuelve or tec or "").strip()

    nota_update_sql = "nota_resolucion = ?," if nota else ""
    params_update = [hora_inicio, hora_fin, new_est]
    if nota:
        params_update.append(nota)
    params_update.extend([quien, item_id])

    cursor.execute(f"""
        UPDATE tareas_diarias_items
        SET hora = ?,
            hora_fin = ?,
            estado_tarea = ?,
            {nota_update_sql}
            fecha_resolucion = datetime('now', 'localtime'),
            resuelta_por = COALESCE(resuelta_por, ?),
            updated_at = datetime('now', 'localtime')
        WHERE id = ?
    """, tuple(params_update))

    cursor.execute(
        "UPDATE tareas_diarias_reportes SET updated_at = datetime('now', 'localtime') WHERE id = ?",
        (reporte_id,)
    )
    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, reporte_id)
    conn.close()
    return full_rep


@app.delete("/api/tareas-diarias/items/{item_id}")
def delete_tarea_diaria_item(item_id: int):
    """Elimina una tarea del borrador diario (solo permitido antes de finalizar el reporte)."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    cursor.execute("""
        SELECT ti.reporte_id, tr.estado
        FROM tareas_diarias_items ti
        JOIN tareas_diarias_reportes tr ON tr.id = ti.reporte_id
        WHERE ti.id = ?
    """, (item_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tarea no encontrada")

    reporte_id, estado_rep = row[0], row[1]
    if estado_rep == "FINALIZADO":
        conn.close()
        raise HTTPException(status_code=400, detail="El reporte diario ya fue finalizado y no permite eliminar tareas.")

    cursor.execute("DELETE FROM tareas_diarias_items WHERE id = ?", (item_id,))
    cursor.execute(
        "UPDATE tareas_diarias_reportes SET updated_at = datetime('now', 'localtime') WHERE id = ?",
        (reporte_id,)
    )
    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, reporte_id)
    conn.close()
    return full_rep


@app.put("/api/tareas-diarias/observaciones")
def update_tarea_diaria_obs(payload: TareaDiariaObsUpdate):
    """Guarda observaciones generales del borrador diario."""
    tec = (payload.tecnico or "").strip()
    if not tec:
        raise HTTPException(status_code=400, detail="Debe indicar el técnico")
    fecha_norm = _norm_fecha_tarea(payload.fecha)

    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    rep = _get_or_create_draft_reporte(cursor, tec, fecha_norm)
    if rep["estado"] == "FINALIZADO":
        conn.close()
        raise HTTPException(status_code=400, detail="El reporte diario ya fue finalizado y no admite cambios.")

    cursor.execute("""
        UPDATE tareas_diarias_reportes
        SET observaciones_generales = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
    """, ((payload.observaciones_generales or "").strip(), rep["id"]))
    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, rep["id"])
    conn.close()
    return full_rep


@app.post("/api/tareas-diarias/finalizar")
def finalizar_reporte_diario(payload: TareaDiariaFinalizar):
    """Cierra y bloquea el reporte diario de tareas generando su folio oficial."""
    tec = (payload.tecnico or "").strip()
    if not tec:
        raise HTTPException(status_code=400, detail="Debe indicar el técnico")
    fecha_norm = _norm_fecha_tarea(payload.fecha)

    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    cursor.execute(
        "SELECT id, estado, folio FROM tareas_diarias_reportes WHERE tecnico = ? AND fecha = ?",
        (tec, fecha_norm)
    )
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=400, detail="No hay tareas registradas para finalizar el reporte diario.")

    rep_id, estado_rep, existing_folio = row[0], row[1], row[2]
    if estado_rep == "FINALIZADO":
        conn.close()
        raise HTTPException(status_code=400, detail="Este reporte diario ya se encuentra realizado y cerrado.")

    cursor.execute("SELECT COUNT(*) FROM tareas_diarias_items WHERE reporte_id = ?", (rep_id,))
    item_count = cursor.fetchone()[0] or 0
    if item_count == 0:
        conn.close()
        raise HTTPException(status_code=400, detail="Debe agregar al menos una tarea antes de realizar el reporte diario.")

    date_prefix = fecha_norm.replace("-", "")
    cursor.execute(
        "SELECT COUNT(*) FROM tareas_diarias_reportes WHERE fecha = ? AND folio IS NOT NULL",
        (fecha_norm,)
    )
    seq = (cursor.fetchone()[0] or 0) + 1
    folio = existing_folio or f"TD-{date_prefix}-{seq:04d}"

    if payload.observaciones_generales is not None:
        cursor.execute("""
            UPDATE tareas_diarias_reportes
            SET estado = 'FINALIZADO',
                folio = ?,
                observaciones_generales = ?,
                fecha_cierre = datetime('now', 'localtime'),
                updated_at = datetime('now', 'localtime')
            WHERE id = ?
        """, (folio, payload.observaciones_generales.strip(), rep_id))
    else:
        cursor.execute("""
            UPDATE tareas_diarias_reportes
            SET estado = 'FINALIZADO',
                folio = ?,
                fecha_cierre = datetime('now', 'localtime'),
                updated_at = datetime('now', 'localtime')
            WHERE id = ?
        """, (folio, rep_id))

    conn.commit()
    full_rep = _fetch_reporte_completo(cursor, rep_id)
    conn.close()
    return full_rep


@app.get("/api/tareas-diarias/historial")
def list_tareas_diarias_historial(
    tecnico: Optional[str] = None,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    estado: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 150
):
    """Lista reportes diarios filtrados por técnico, rango de fechas, estado o texto."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)

    clauses = []
    params: List[Any] = []

    if tecnico and tecnico.strip() and tecnico.strip().upper() != "TODOS":
        clauses.append("tr.tecnico = ?")
        params.append(tecnico.strip())
    if fecha_inicio and fecha_inicio.strip():
        clauses.append("date(tr.fecha) >= date(?)")
        params.append(fecha_inicio.strip())
    if fecha_fin and fecha_fin.strip():
        clauses.append("date(tr.fecha) <= date(?)")
        params.append(fecha_fin.strip())
    if estado and estado.strip():
        clauses.append("tr.estado = ?")
        params.append(estado.strip().upper())
    if q and q.strip():
        term = f"%{q.strip()}%"
        clauses.append("""(
            COALESCE(tr.folio, '') LIKE ? OR tr.tecnico LIKE ? OR COALESCE(tr.observaciones_generales, '') LIKE ?
            OR EXISTS (
                SELECT 1 FROM tareas_diarias_items ti
                WHERE ti.reporte_id = tr.id AND (ti.servicio LIKE ? OR ti.descripcion LIKE ? OR COALESCE(ti.equipo, '') LIKE ? OR ti.tipo_tarea LIKE ?)
            )
        )""")
        params.extend([term] * 7)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    cursor.execute(f"""
        SELECT tr.id, tr.folio, tr.tecnico, tr.fecha,
               strftime('%d/%m/%Y', tr.fecha) as fecha_fmt,
               tr.estado, tr.observaciones_generales,
               strftime('%d/%m/%Y %H:%M', tr.fecha_cierre) as fecha_cierre_fmt,
               tr.fecha_cierre
        FROM tareas_diarias_reportes tr
        {where_sql}
        ORDER BY tr.fecha DESC, tr.id DESC
        LIMIT ?
    """, tuple(params + [limit]))

    reportes = [dict(r) for r in cursor.fetchall()]
    for rep in reportes:
        cursor.execute("""
            SELECT id, reporte_id, hora, hora_fin, servicio, tipo_tarea, equipo, descripcion, estado_tarea
            FROM tareas_diarias_items
            WHERE reporte_id = ?
            ORDER BY COALESCE(hora, '00:00') ASC, id ASC
        """, (rep["id"],))
        rep["items"] = [dict(it) for it in cursor.fetchall()]
        rep["total_items"] = len(rep["items"])

    conn.close()
    return [r for r in reportes if r["total_items"] > 0 or r["estado"] == "FINALIZADO"]


class TareaDiariaResolver(BaseModel):
    tecnico_resuelve: Optional[str] = None
    nota_resolucion: Optional[str] = ""
    registrar_en_jornada_fecha: Optional[str] = None


def _query_tareas_items_joined(
    cursor,
    is_resolved: bool,
    tecnico: Optional[str] = None,
    fecha_antes_de: Optional[str] = None,
    incluir_hoy: bool = True,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 120
) -> List[dict]:
    """Consulta tareas individuales (pendientes de hoy/días previos o resueltas/completadas)."""
    clauses = []
    params: List[Any] = []

    if is_resolved:
        clauses.append("LOWER(TRIM(ti.estado_tarea)) = 'completada'")
    else:
        clauses.append("LOWER(TRIM(ti.estado_tarea)) != 'completada'")
        if fecha_antes_de and fecha_antes_de.strip():
            op = "<=" if incluir_hoy else "<"
            clauses.append(f"date(tr.fecha) {op} date(?)")
            params.append(fecha_antes_de.strip()[:10])

    if tecnico and tecnico.strip() and tecnico.strip().upper() != "TODOS":
        clauses.append("tr.tecnico = ?")
        params.append(tecnico.strip())

    if fecha_inicio and fecha_inicio.strip():
        clauses.append("date(tr.fecha) >= date(?)")
        params.append(fecha_inicio.strip()[:10])

    if fecha_fin and fecha_fin.strip():
        clauses.append("date(tr.fecha) <= date(?)")
        params.append(fecha_fin.strip()[:10])

    if q and q.strip():
        term = f"%{q.strip()}%"
        clauses.append(
            "(ti.servicio LIKE ? OR ti.descripcion LIKE ? OR COALESCE(ti.equipo, '') LIKE ? "
            "OR ti.tipo_tarea LIKE ? OR tr.tecnico LIKE ? OR COALESCE(ti.nota_resolucion, '') LIKE ?)"
        )
        params.extend([term] * 6)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    order_sql = (
        "COALESCE(ti.fecha_resolucion, tr.fecha || ' ' || COALESCE(ti.hora, '00:00')) DESC, ti.id DESC"
        if is_resolved
        else "tr.fecha DESC, COALESCE(ti.hora, '00:00') DESC, ti.id DESC"
    )

    cursor.execute(f"""
        SELECT ti.id, ti.reporte_id, ti.hora, ti.hora_fin, ti.servicio, ti.tipo_tarea, ti.equipo,
               ti.descripcion, ti.estado_tarea,
               ti.fecha_resolucion,
               strftime('%d/%m/%Y %H:%M', ti.fecha_resolucion) as fecha_resolucion_fmt,
               ti.resuelta_por, ti.nota_resolucion,
               tr.fecha,
               strftime('%d/%m/%Y', tr.fecha) as fecha_fmt,
               tr.tecnico, tr.folio, tr.estado as reporte_estado
        FROM tareas_diarias_items ti
        JOIN tareas_diarias_reportes tr ON tr.id = ti.reporte_id
        {where_sql}
        ORDER BY {order_sql}
        LIMIT ?
    """, tuple(params + [limit]))
    return [dict(r) for r in cursor.fetchall()]


@app.get("/api/tareas-diarias/pendientes")
def list_tareas_pendientes_anteriores(
    tecnico: Optional[str] = None,
    fecha_referencia: Optional[str] = None,
    solo_anteriores: bool = False,
    limit: int = 120
):
    """Retorna tareas pendientes o en proceso acumuladas (incluyendo las del día actual por defecto)."""
    ref_norm = _norm_fecha_tarea(fecha_referencia) if fecha_referencia and fecha_referencia.strip() else None
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    rows = _query_tareas_items_joined(
        cursor,
        is_resolved=False,
        tecnico=tecnico,
        fecha_antes_de=ref_norm,
        incluir_hoy=not solo_anteriores,
        limit=limit
    )
    conn.close()
    return rows


@app.get("/api/tareas-diarias/resueltas")
def list_tareas_resueltas(
    tecnico: Optional[str] = None,
    fecha_inicio: Optional[str] = None,
    fecha_fin: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 120
):
    """Retorna tareas completadas/resueltas, incluyendo las que quedaron pendientes de días previos."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    rows = _query_tareas_items_joined(
        cursor,
        is_resolved=True,
        tecnico=tecnico,
        fecha_inicio=fecha_inicio,
        fecha_fin=fecha_fin,
        q=q,
        limit=limit
    )
    conn.close()
    return rows


@app.post("/api/tareas-diarias/items/{item_id}/resolver")
def resolve_tarea_pendiente(item_id: int, payload: TareaDiariaResolver):
    """Marca como resuelta (Completada) una tarea pendiente de días anteriores y opcionalmente registra seguimiento hoy."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)

    cursor.execute("""
        SELECT ti.id, ti.reporte_id, ti.servicio, ti.tipo_tarea, ti.equipo, ti.descripcion, ti.estado_tarea,
               tr.tecnico, tr.fecha as fecha_orig, strftime('%d/%m/%Y', tr.fecha) as fecha_orig_fmt
        FROM tareas_diarias_items ti
        JOIN tareas_diarias_reportes tr ON tr.id = ti.reporte_id
        WHERE ti.id = ?
    """, (item_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Tarea pendiente no encontrada")

    item_info = dict(row)
    quien = (payload.tecnico_resuelve or item_info["tecnico"] or "Técnico EEMM").strip()
    nota = (payload.nota_resolucion or "").strip()

    cursor.execute("""
        UPDATE tareas_diarias_items
        SET estado_tarea = 'Completada',
            fecha_resolucion = datetime('now', 'localtime'),
            resuelta_por = ?,
            nota_resolucion = ?,
            updated_at = datetime('now', 'localtime')
        WHERE id = ?
    """, (quien, nota, item_id))

    added_to_today = False
    if payload.registrar_en_jornada_fecha and payload.registrar_en_jornada_fecha.strip():
        fecha_hoy = _norm_fecha_tarea(payload.registrar_en_jornada_fecha)
        if fecha_hoy != (item_info.get("fecha_orig") or "")[:10]:
            rep_hoy = _get_or_create_draft_reporte(cursor, quien, fecha_hoy)
            if rep_hoy["estado"] != "FINALIZADO" and rep_hoy["id"] != item_info["reporte_id"]:
                desc_hoy = f"Resolución tarea pendiente del {item_info['fecha_orig_fmt']}: {item_info['descripcion']}"
                if nota:
                    desc_hoy += f" ({nota})"
                cursor.execute("""
                    INSERT INTO tareas_diarias_items (
                        reporte_id, hora, servicio, tipo_tarea, equipo, descripcion, estado_tarea,
                        fecha_resolucion, resuelta_por, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, 'Completada', datetime('now', 'localtime'), ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
                """, (
                    rep_hoy["id"],
                    datetime.now().strftime("%H:%M"),
                    item_info["servicio"],
                    item_info["tipo_tarea"],
                    item_info["equipo"] or "",
                    desc_hoy,
                    quien
                ))
                added_to_today = True

    conn.commit()
    conn.close()
    return {
        "status": "ok",
        "item_id": item_id,
        "added_to_today": added_to_today,
        "message": "Tarea marcada como resuelta exitosamente."
    }


def _pdf_response(pdf_bytes: bytes, filename: str, download: bool) -> Response:
    disposition = "attachment" if download else "inline"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"{disposition}; filename=\"{filename}\"",
            "Content-Type": "application/pdf",
            "Cache-Control": "no-cache"
        }
    )


@app.get("/api/tareas-diarias/reportes/{reporte_id}/pdf")
def get_tarea_diaria_reporte_pdf(reporte_id: int, download: bool = False):
    """Genera el PDF individual de un reporte diario específico."""
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    rep = _fetch_reporte_completo(cursor, reporte_id)
    conn.close()
    if not rep:
        raise HTTPException(status_code=404, detail="Reporte diario no encontrado")
    pdf_bytes = generate_tareas_diarias_pdf([rep], rep["fecha"], rep["tecnico"])
    folio_clean = (rep.get("folio") or f"TD_{rep['fecha']}_{reporte_id}").replace("/", "_")
    return _pdf_response(pdf_bytes, f"Reporte_Diario_{folio_clean}.pdf", download)


@app.get("/api/tareas-diarias/pdf/diario")
def get_tareas_diario_por_tecnico_pdf(
    fecha: Optional[str] = None,
    tecnico: Optional[str] = None,
    download: bool = False
):
    """Genera el reporte PDF diario por técnico (o consolidado de técnicos) para una fecha dada."""
    fecha_norm = _norm_fecha_tarea(fecha)
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    reportes = _query_reportes_con_items(cursor, fecha_norm, fecha_norm, tecnico)
    tec_firma = None
    if tecnico and tecnico.strip():
        cursor.execute("SELECT firma FROM perfiles WHERE (tecnico = ? OR nombre = ?) AND firma IS NOT NULL AND firma != '' LIMIT 1", (tecnico.strip(), tecnico.strip()))
        f_row = cursor.fetchone()
        if f_row and f_row["firma"]:
            tec_firma = f_row["firma"]
    conn.close()

    if not reportes and tecnico and tecnico.strip():
        reportes = [{"tecnico": tecnico.strip(), "fecha": fecha_norm, "estado": "SIN REGISTROS", "items": []}]

    pdf_bytes = generate_tareas_diarias_pdf(reportes, fecha_norm, tecnico, tecnico_firma=tec_firma)
    tec_slug = f"_{re.sub(r'[^A-Za-z0-9_-]+', '_', tecnico.strip())}" if (tecnico and tecnico.strip()) else "_Todos"
    return _pdf_response(pdf_bytes, f"Reporte_Diario_Tareas{tec_slug}_{fecha_norm}.pdf", download)


@app.get("/api/tareas-diarias/pdf/semanal")
def get_tareas_semanal_por_tecnico_pdf(
    fecha_inicio: str,
    fecha_fin: str,
    tecnico: Optional[str] = None,
    download: bool = False
):
    """Genera el reporte PDF semanal consolidado de labores por técnico."""
    ini_norm = _norm_fecha_tarea(fecha_inicio)
    fin_norm = _norm_fecha_tarea(fecha_fin)
    conn = get_db()
    cursor = conn.cursor()
    _ensure_tareas_tables(cursor)
    reportes = _query_reportes_con_items(cursor, ini_norm, fin_norm, tecnico)
    conn.close()

    pdf_bytes = generate_tareas_semanal_pdf(reportes, ini_norm, fin_norm, tecnico)
    tec_slug = f"_{re.sub(r'[^A-Za-z0-9_-]+', '_', tecnico.strip())}" if (tecnico and tecnico.strip()) else "_Todos"
    return _pdf_response(pdf_bytes, f"Reporte_Semanal_Tareas{tec_slug}_{ini_norm}_{fin_norm}.pdf", download)


# Catálogo oficial de pautas técnicas por categoría
PAUTAS_POR_CATEGORIA = {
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
}

@app.get("/api/pautas")
def get_pautas():
    return PAUTAS_POR_CATEGORIA

# Servir uploads y archivos estáticos
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def serve_home():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))

if __name__ == "__main__":
    import uvicorn
    print("Iniciando servidor EEMM en http://localhost:8000 ...")
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
