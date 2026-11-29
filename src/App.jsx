import { useEffect, useState } from 'react';
import {
    getMaterias,
    createMateria,
    updateMateria,
    deleteMateria,
    getTareas,
    createTarea,
    updateTarea,
    deleteTarea,
    getTareaDetalle,
    getAllNotas,
    createNota,
    updateNota,
    deleteNota,
    getAllHistorial
} from './services/api';
import './App.css';

const ESTADOS = ['Pendiente', 'En progreso', 'Completada'];
const PRIORIDADES = ['Baja', 'Media', 'Alta'];
const COLORES_SUGERIDOS = ['#4F46E5', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

function formatoInputFechaLocal(isoString) {
    if (!isoString) return '';
    const fecha = new Date(isoString);
    if (Number.isNaN(fecha.getTime())) return '';
    const offsetMs = fecha.getTimezoneOffset() * 60000;
    return new Date(fecha.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function App() {
    const [materias, setMaterias] = useState([]);
    const [tareas, setTareas] = useState([]);
    const [materiaFiltro, setMateriaFiltro] = useState('todas');
    const [seccionActiva, setSeccionActiva] = useState('dashboard');

    const [tareaSeleccionadaId, setTareaSeleccionadaId] = useState(null);
    const [detalle, setDetalle] = useState(null);

    // Vista global de Historial / Notas
    const [todasNotas, setTodasNotas] = useState([]);
    const [todoHistorial, setTodoHistorial] = useState([]);
    const [filtroTareaGlobal, setFiltroTareaGlobal] = useState('todas');

    // Crear tarea
    const [mostrarFormTarea, setMostrarFormTarea] = useState(true);
    const [nuevaTarea, setNuevaTarea] = useState({
        materia_id: '',
        titulo: '',
        descripcion: '',
        fecha_entrega: '',
        prioridad: 'Media',
        estado: 'Pendiente'
    });

    // Editar tarea
    const [tareaEditandoId, setTareaEditandoId] = useState(null);
    const [tareaEditForm, setTareaEditForm] = useState({
        materia_id: '',
        titulo: '',
        descripcion: '',
        fecha_entrega: '',
        prioridad: 'Media',
        estado: 'Pendiente'
    });

    // Materias
    const [nuevaMateria, setNuevaMateria] = useState({
        nombre: '',
        descripcion: '',
        color: '#4F46E5'
    });
    const [materiaEditandoId, setMateriaEditandoId] = useState(null);
    const [materiaEditForm, setMateriaEditForm] = useState({
        nombre: '',
        descripcion: '',
        color: '#4F46E5'
    });

    // Notas y checklist
    const [nuevaNota, setNuevaNota] = useState({
        titulo: '',
        contenido: '',
        etiquetasTexto: ''
    });
    const [nuevoPasoChecklist, setNuevoPasoChecklist] = useState({});

    const [cargando, setCargando] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [avisoMsg, setAvisoMsg] = useState('');

    async function cargarDatosIniciales() {
        try {
            setCargando(true);
            setErrorMsg('');
            const [mats, tars] = await Promise.all([getMaterias(), getTareas()]);
            setMaterias(mats);
            setTareas(tars);

            if (mats.length > 0) {
                setNuevaTarea((prev) => ({
                    ...prev,
                    materia_id: mats.some((m) => String(m.id) === String(prev.materia_id))
                        ? prev.materia_id
                        : String(mats[0].id)
                }));
            } else {
                setNuevaTarea((prev) => ({ ...prev, materia_id: '' }));
            }

            if (tars.length > 0) {
                const existePrevia = tars.some((t) => t.id === tareaSeleccionadaId);
                const idObjetivo = existePrevia ? tareaSeleccionadaId : tars[0].id;
                setTareaSeleccionadaId(idObjetivo);
                await cargarDetalle(idObjetivo);
            } else {
                setTareaSeleccionadaId(null);
                setDetalle(null);
            }
        } catch (err) {
            setErrorMsg(err.message);
        } finally {
            setCargando(false);
        }
    }

    async function cargarDetalle(idTarea) {
        if (!idTarea) {
            setDetalle(null);
            return;
        }
        try {
            const data = await getTareaDetalle(idTarea);
            setDetalle(data);
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function cargarVistaHistorialNotas() {
        try {
            setErrorMsg('');
            const [notasData, histData] = await Promise.all([getAllNotas(), getAllHistorial()]);
            setTodasNotas(Array.isArray(notasData) ? notasData : []);
            setTodoHistorial(Array.isArray(histData) ? histData : []);
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    useEffect(() => {
        cargarDatosIniciales();
    }, []);

    useEffect(() => {
        if (seccionActiva === 'historial-notas') {
            cargarVistaHistorialNotas();
        }
    }, [seccionActiva]);

    // --- Acciones de Materias ---
    async function handleCrearMateria(e) {
        e.preventDefault();
        setErrorMsg('');
        setAvisoMsg('');
        try {
            const creada = await createMateria({
                nombre: nuevaMateria.nombre.trim(),
                descripcion: nuevaMateria.descripcion.trim() || null,
                color: nuevaMateria.color
            });
            setNuevaMateria({ nombre: '', descripcion: '', color: '#4F46E5' });
            const mats = await getMaterias();
            setMaterias(mats);
            setNuevaTarea((prev) => ({ ...prev, materia_id: String(creada.id) }));
            setAvisoMsg(`Materia "${creada.nombre}" creada en Supabase.`);
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    function iniciarEdicionMateria(mat) {
        setMateriaEditandoId(mat.id);
        setMateriaEditForm({
            nombre: mat.nombre || '',
            descripcion: mat.descripcion || '',
            color: mat.color || '#4F46E5'
        });
    }

    async function handleGuardarEdicionMateria(e, idMateria) {
        e.preventDefault();
        setErrorMsg('');
        setAvisoMsg('');
        try {
            await updateMateria(idMateria, {
                nombre: materiaEditForm.nombre.trim(),
                descripcion: materiaEditForm.descripcion.trim() || null,
                color: materiaEditForm.color
            });
            setMateriaEditandoId(null);
            const [mats, tars] = await Promise.all([getMaterias(), getTareas()]);
            setMaterias(mats);
            setTareas(tars);
            if (tareaSeleccionadaId) {
                await cargarDetalle(tareaSeleccionadaId);
            }
            setAvisoMsg('Materia actualizada correctamente.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleEliminarMateria(idMateria) {
        setErrorMsg('');
        setAvisoMsg('');
        try {
            await deleteMateria(idMateria);
            if (String(materiaFiltro) === String(idMateria)) {
                setMateriaFiltro('todas');
            }
            const [mats, tars] = await Promise.all([getMaterias(), getTareas()]);
            setMaterias(mats);
            setTareas(tars);

            if (mats.length > 0) {
                setNuevaTarea((prev) => ({ ...prev, materia_id: String(mats[0].id) }));
            }

            if (tars.length > 0) {
                const sigueExistiendo = tars.some((t) => t.id === tareaSeleccionadaId);
                const siguienteId = sigueExistiendo ? tareaSeleccionadaId : tars[0].id;
                setTareaSeleccionadaId(siguienteId);
                await cargarDetalle(siguienteId);
            } else {
                setTareaSeleccionadaId(null);
                setDetalle(null);
            }
            setAvisoMsg('Materia eliminada y tareas asociadas actualizadas.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    // --- Acciones de Tareas ---
    async function handleSeleccionarTarea(idTarea) {
        setTareaSeleccionadaId(idTarea);
        setErrorMsg('');
        await cargarDetalle(idTarea);
    }

    async function handleCrearTarea(e) {
        e.preventDefault();
        setErrorMsg('');
        setAvisoMsg('');

        try {
            const payload = {
                materia_id: Number(nuevaTarea.materia_id),
                titulo: nuevaTarea.titulo.trim(),
                descripcion: nuevaTarea.descripcion.trim() || null,
                fecha_entrega: nuevaTarea.fecha_entrega
                    ? new Date(nuevaTarea.fecha_entrega).toISOString()
                    : null,
                prioridad: nuevaTarea.prioridad,
                estado: nuevaTarea.estado
            };

            const creada = await createTarea(payload);
            setNuevaTarea((prev) => ({
                ...prev,
                titulo: '',
                descripcion: '',
                fecha_entrega: ''
            }));

            const tars = await getTareas();
            setTareas(tars);
            setTareaSeleccionadaId(creada.id);
            await cargarDetalle(creada.id);
            setAvisoMsg('Tarea creada en Supabase.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    function iniciarEdicionTarea(tarea) {
        setTareaEditandoId(tarea.id);
        setTareaEditForm({
            materia_id: String(tarea.materia_id),
            titulo: tarea.titulo || '',
            descripcion: tarea.descripcion || '',
            fecha_entrega: formatoInputFechaLocal(tarea.fecha_entrega),
            prioridad: tarea.prioridad || 'Media',
            estado: tarea.estado || 'Pendiente'
        });
    }

    async function handleGuardarEdicionTarea(e, idTarea) {
        e.preventDefault();
        setErrorMsg('');
        setAvisoMsg('');

        try {
            const payload = {
                materia_id: Number(tareaEditForm.materia_id),
                titulo: tareaEditForm.titulo.trim(),
                descripcion: tareaEditForm.descripcion.trim() || null,
                fecha_entrega: tareaEditForm.fecha_entrega
                    ? new Date(tareaEditForm.fecha_entrega).toISOString()
                    : null,
                prioridad: tareaEditForm.prioridad,
                estado: tareaEditForm.estado
            };

            const res = await updateTarea(idTarea, payload);
            setTareaEditandoId(null);

            const tars = await getTareas();
            setTareas(tars);
            if (tareaSeleccionadaId === idTarea) {
                await cargarDetalle(idTarea);
            }
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }

            setAvisoMsg(
                res.advertencia_historial ||
                    'Tarea actualizada y cambios registrados en historial_cambios.'
            );
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleCambiarEstado(idTarea, nuevoEstado) {
        setErrorMsg('');
        setAvisoMsg('');
        try {
            await updateTarea(idTarea, { estado: nuevoEstado });
            const tars = await getTareas();
            setTareas(tars);
            if (tareaSeleccionadaId === idTarea) {
                await cargarDetalle(idTarea);
            }
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }
            setAvisoMsg(`Estado actualizado a "${nuevoEstado}" y registrado en historial.`);
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleEliminarTarea(idTarea) {
        setErrorMsg('');
        setAvisoMsg('');
        try {
            await deleteTarea(idTarea);
            if (tareaEditandoId === idTarea) {
                setTareaEditandoId(null);
            }
            const tars = await getTareas();
            setTareas(tars);

            if (tareaSeleccionadaId === idTarea) {
                const siguiente = tars[0]?.id ?? null;
                setTareaSeleccionadaId(siguiente);
                await cargarDetalle(siguiente);
            }
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }
            setAvisoMsg('Tarea eliminada y datos asociados limpiados.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    // --- Acciones de Notas y Checklist ---
    async function handleCrearNota(e) {
        e.preventDefault();
        if (!tareaSeleccionadaId) return;
        setErrorMsg('');
        setAvisoMsg('');

        try {
            const etiquetas = nuevaNota.etiquetasTexto
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean);

            await createNota({
                tarea_id: Number(tareaSeleccionadaId),
                titulo: nuevaNota.titulo.trim(),
                contenido: nuevaNota.contenido.trim(),
                etiquetas,
                checklist: []
            });

            setNuevaNota({ titulo: '', contenido: '', etiquetasTexto: '' });
            await cargarDetalle(tareaSeleccionadaId);
            setAvisoMsg('Nota guardada en MongoDB Atlas.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleToggleChecklist(nota, indexItem) {
        const checklistActualizado = (nota.checklist || []).map((item, idx) =>
            idx === indexItem ? { ...item, completado: !item.completado } : item
        );

        try {
            await updateNota(nota._id, { checklist: checklistActualizado });
            await cargarDetalle(tareaSeleccionadaId);
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleAgregarPasoChecklist(e, nota) {
        e.preventDefault();
        const texto = (nuevoPasoChecklist[nota._id] || '').trim();
        if (!texto) return;

        const checklistActualizado = [
            ...(Array.isArray(nota.checklist) ? nota.checklist : []),
            { texto, completado: false }
        ];

        try {
            await updateNota(nota._id, { checklist: checklistActualizado });
            setNuevoPasoChecklist((prev) => ({ ...prev, [nota._id]: '' }));
            await cargarDetalle(tareaSeleccionadaId);
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }
            setAvisoMsg('Paso agregado al checklist.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    async function handleEliminarNota(notaId) {
        try {
            await deleteNota(notaId);
            await cargarDetalle(tareaSeleccionadaId);
            if (seccionActiva === 'historial-notas') {
                await cargarVistaHistorialNotas();
            }
            setAvisoMsg('Nota eliminada.');
        } catch (err) {
            setErrorMsg(err.message);
        }
    }

    const tareasFiltradas =
        materiaFiltro === 'todas'
            ? tareas
            : tareas.filter((t) => String(t.materia_id) === String(materiaFiltro));

    const notasFiltradasGlobales =
        filtroTareaGlobal === 'todas'
            ? todasNotas
            : todasNotas.filter((n) => String(n.tarea_id) === String(filtroTareaGlobal));

    const historialFiltradoGlobal =
        filtroTareaGlobal === 'todas'
            ? todoHistorial
            : todoHistorial.filter((h) => String(h.tarea_id) === String(filtroTareaGlobal));

    const totalTareas = tareas.length;
    const completadasCount = tareas.filter((t) => t.estado === 'Completada').length;
    const enProgresoCount = tareas.filter((t) => t.estado === 'En progreso').length;
    const porcentajeProgreso =
        totalTareas > 0 ? Math.round((completadasCount / totalTareas) * 100) : 0;

    const fechaHoy = new Date().toLocaleDateString('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    });

    function nombreTareaPorId(id) {
        const encontrada = tareas.find((t) => String(t.id) === String(id));
        return encontrada ? encontrada.titulo : `Tarea #${id}`;
    }

    return (
        <div className="studia-shell">
            <aside className="sidebar">
                <div className="brand">
                    <span>Studia</span>
                </div>

                <div className="nav-group">
                    <div className="nav-label">Menú</div>
                    <button
                        type="button"
                        className={`nav-btn ${seccionActiva === 'dashboard' ? 'active' : ''}`}
                        onClick={() => setSeccionActiva('dashboard')}
                    >
                        <span>Dashboard</span>
                    </button>
                    <button
                        type="button"
                        className={`nav-btn ${seccionActiva === 'materias' ? 'active' : ''}`}
                        onClick={() => setSeccionActiva('materias')}
                    >
                        <span>Materias</span>
                        <span>{materias.length}</span>
                    </button>
                    <button
                        type="button"
                        className={`nav-btn ${seccionActiva === 'historial-notas' ? 'active' : ''}`}
                        onClick={() => setSeccionActiva('historial-notas')}
                    >
                        <span>Historial / Notas</span>
                    </button>
                </div>

                <div className="nav-group">
                    <div className="nav-label">Filtrar por materia</div>
                    <button
                        type="button"
                        className={`nav-btn ${materiaFiltro === 'todas' ? 'active' : ''}`}
                        onClick={() => {
                            setMateriaFiltro('todas');
                            setSeccionActiva('dashboard');
                        }}
                    >
                        <span>Todas las materias</span>
                        <span>{tareas.length}</span>
                    </button>

                    {materias.map((mat) => (
                        <button
                            key={mat.id}
                            type="button"
                            className={`nav-btn ${String(materiaFiltro) === String(mat.id) ? 'active' : ''}`}
                            onClick={() => {
                                setMateriaFiltro(String(mat.id));
                                setSeccionActiva('dashboard');
                            }}
                        >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span
                                    className="dot"
                                    style={{ backgroundColor: mat.color || '#4f46e5' }}
                                />
                                {mat.nombre}
                            </span>
                        </button>
                    ))}
                </div>
            </aside>

            <main className="main-content">
                <header className="top-bar">
                    <div>
                        <h1>
                            {seccionActiva === 'materias'
                                ? 'Gestión de Materias'
                                : seccionActiva === 'historial-notas'
                                  ? 'Historial y Notas (MongoDB Atlas)'
                                  : 'Study Dashboard'}
                        </h1>
                        <p style={{ textTransform: 'capitalize' }}>
                            {fechaHoy} · Supabase (SQL) + MongoDB Atlas (NoSQL)
                        </p>
                    </div>

                    <div className="top-actions">
                        {seccionActiva === 'dashboard' && (
                            <button
                                type="button"
                                className="btn"
                                onClick={() => setMostrarFormTarea((prev) => !prev)}
                            >
                                {mostrarFormTarea ? 'Ocultar formulario' : '+ Nueva tarea'}
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                                cargarDatosIniciales();
                                if (seccionActiva === 'historial-notas') {
                                    cargarVistaHistorialNotas();
                                }
                            }}
                        >
                            Actualizar todo
                        </button>
                    </div>
                </header>

                {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
                {avisoMsg && <div className="alert alert-success">{avisoMsg}</div>}

                <section className="kpi-grid">
                    <div className="kpi-card kpi-indigo">
                        <span className="kpi-title">Progreso general</span>
                        <strong className="kpi-value">{porcentajeProgreso}%</strong>
                        <small className="kpi-sub">
                            {completadasCount} de {totalTareas} tareas completadas
                        </small>
                    </div>

                    <div className="kpi-card kpi-emerald">
                        <span className="kpi-title">Completadas</span>
                        <strong className="kpi-value">{completadasCount}</strong>
                        <small className="kpi-sub">Registradas en Supabase</small>
                    </div>

                    <div className="kpi-card kpi-purple">
                        <span className="kpi-title">En progreso</span>
                        <strong className="kpi-value">{enProgresoCount}</strong>
                        <small className="kpi-sub">Activas en tu plan</small>
                    </div>

                    <div className="kpi-card kpi-amber">
                        <span className="kpi-title">Materias</span>
                        <strong className="kpi-value">{materias.length}</strong>
                        <small className="kpi-sub">Áreas académicas</small>
                    </div>
                </section>

                {cargando ? (
                    <div className="card">
                        <p>Cargando datos de Studia...</p>
                    </div>
                ) : seccionActiva === 'materias' ? (
                    <section className="card">
                        <h2 style={{ marginTop: 0 }}>Materias ({materias.length})</h2>

                        <form onSubmit={handleCrearMateria} className="form-box">
                            <div className="form-row-2">
                                <input
                                    type="text"
                                    className="input-sm"
                                    placeholder="Nombre de la materia (ej. Redes y Seguridad)"
                                    value={nuevaMateria.nombre}
                                    onChange={(e) =>
                                        setNuevaMateria({ ...nuevaMateria, nombre: e.target.value })
                                    }
                                    required
                                />

                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <input
                                        type="color"
                                        value={nuevaMateria.color}
                                        onChange={(e) =>
                                            setNuevaMateria({ ...nuevaMateria, color: e.target.value })
                                        }
                                        style={{
                                            width: '44px',
                                            height: '36px',
                                            border: 'none',
                                            background: 'transparent'
                                        }}
                                    />
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        {COLORES_SUGERIDOS.map((col) => (
                                            <button
                                                key={col}
                                                type="button"
                                                onClick={() =>
                                                    setNuevaMateria({ ...nuevaMateria, color: col })
                                                }
                                                style={{
                                                    width: '22px',
                                                    height: '22px',
                                                    borderRadius: '50%',
                                                    backgroundColor: col,
                                                    border:
                                                        nuevaMateria.color === col
                                                            ? '2px solid #0f172a'
                                                            : '1px solid #cbd5e1',
                                                    padding: 0,
                                                    cursor: 'pointer'
                                                }}
                                                title={col}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <input
                                type="text"
                                className="input-sm"
                                placeholder="Descripción corta (opcional)"
                                value={nuevaMateria.descripcion}
                                onChange={(e) =>
                                    setNuevaMateria({
                                        ...nuevaMateria,
                                        descripcion: e.target.value
                                    })
                                }
                            />

                            <button type="submit" className="btn btn-primary">
                                Crear materia
                            </button>
                        </form>

                        <div className="subjects-grid">
                            {materias.map((mat) => {
                                const conteoTareas = tareas.filter(
                                    (t) => String(t.materia_id) === String(mat.id)
                                ).length;
                                const estaEditando = materiaEditandoId === mat.id;

                                return (
                                    <div
                                        key={mat.id}
                                        className="subject-card"
                                        style={{ borderLeftColor: mat.color || '#4f46e5' }}
                                    >
                                        {estaEditando ? (
                                            <form
                                                onSubmit={(e) =>
                                                    handleGuardarEdicionMateria(e, mat.id)
                                                }
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: '8px'
                                                }}
                                            >
                                                <input
                                                    type="text"
                                                    className="input-sm"
                                                    value={materiaEditForm.nombre}
                                                    onChange={(e) =>
                                                        setMateriaEditForm({
                                                            ...materiaEditForm,
                                                            nombre: e.target.value
                                                        })
                                                    }
                                                    required
                                                />
                                                <input
                                                    type="text"
                                                    className="input-sm"
                                                    value={materiaEditForm.descripcion}
                                                    onChange={(e) =>
                                                        setMateriaEditForm({
                                                            ...materiaEditForm,
                                                            descripcion: e.target.value
                                                        })
                                                    }
                                                />
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: '8px'
                                                    }}
                                                >
                                                    <input
                                                        type="color"
                                                        value={materiaEditForm.color}
                                                        onChange={(e) =>
                                                            setMateriaEditForm({
                                                                ...materiaEditForm,
                                                                color: e.target.value
                                                            })
                                                        }
                                                    />
                                                    <div style={{ display: 'flex', gap: '6px' }}>
                                                        <button
                                                            type="submit"
                                                            className="btn btn-primary"
                                                        >
                                                            Guardar
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn"
                                                            onClick={() => setMateriaEditandoId(null)}
                                                        >
                                                            Cancelar
                                                        </button>
                                                    </div>
                                                </div>
                                            </form>
                                        ) : (
                                            <>
                                                <div>
                                                    <div
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '8px',
                                                            fontWeight: 700,
                                                            fontSize: '1rem'
                                                        }}
                                                    >
                                                        <span
                                                            className="dot"
                                                            style={{
                                                                backgroundColor:
                                                                    mat.color || '#4f46e5'
                                                            }}
                                                        />
                                                        <span>{mat.nombre}</span>
                                                    </div>
                                                    {mat.descripcion && (
                                                        <p
                                                            style={{
                                                                margin: '6px 0 0',
                                                                fontSize: '0.86rem',
                                                                color: 'var(--text-secondary)'
                                                            }}
                                                        >
                                                            {mat.descripcion}
                                                        </p>
                                                    )}
                                                </div>

                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        gap: '8px',
                                                        paddingTop: '8px',
                                                        borderTop: '1px solid var(--border-soft)'
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        className="btn"
                                                        onClick={() => {
                                                            setMateriaFiltro(String(mat.id));
                                                            setSeccionActiva('dashboard');
                                                        }}
                                                    >
                                                        Ver tareas ({conteoTareas})
                                                    </button>

                                                    <div style={{ display: 'flex', gap: '6px' }}>
                                                        <button
                                                            type="button"
                                                            className="btn"
                                                            onClick={() =>
                                                                iniciarEdicionMateria(mat)
                                                            }
                                                        >
                                                            Editar
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn-danger-ghost"
                                                            onClick={() =>
                                                                handleEliminarMateria(mat.id)
                                                            }
                                                        >
                                                            Borrar
                                                        </button>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                ) : seccionActiva === 'historial-notas' ? (
                    <div className="workspace-grid">
                        <section className="card">
                            <div className="progress-header">
                                <h2>Notas guardadas ({notasFiltradasGlobales.length})</h2>
                                <select
                                    className="select-sm"
                                    value={filtroTareaGlobal}
                                    onChange={(e) => setFiltroTareaGlobal(e.target.value)}
                                >
                                    <option value="todas">Todas las tareas</option>
                                    {tareas.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.titulo}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {notasFiltradasGlobales.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>
                                    No hay notas en este filtro.
                                </p>
                            ) : (
                                notasFiltradasGlobales.map((nota) => (
                                    <div key={nota._id} className="note-item">
                                        <div
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <div>
                                                <strong>{nota.titulo}</strong>
                                                <div className="task-meta">
                                                    Tarea: {nombreTareaPorId(nota.tarea_id)}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn"
                                                onClick={() => {
                                                    setTareaSeleccionadaId(nota.tarea_id);
                                                    cargarDetalle(nota.tarea_id);
                                                    setSeccionActiva('dashboard');
                                                }}
                                            >
                                                Ver tarea
                                            </button>
                                        </div>

                                        {nota.contenido && (
                                            <p style={{ margin: '8px 0', fontSize: '0.88rem' }}>
                                                {nota.contenido}
                                            </p>
                                        )}

                                        {Array.isArray(nota.etiquetas) &&
                                            nota.etiquetas.length > 0 && (
                                                <div>
                                                    {nota.etiquetas.map((tag, i) => (
                                                        <span key={i} className="tag-chip">
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                    </div>
                                ))
                            )}
                        </section>

                        <aside className="card">
                            <h2 style={{ marginTop: 0 }}>
                                Historial de cambios ({historialFiltradoGlobal.length})
                            </h2>

                            {historialFiltradoGlobal.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>
                                    Sin registros de historial en este filtro.
                                </p>
                            ) : (
                                historialFiltradoGlobal.map((h) => (
                                    <div key={h._id} className="history-item">
                                        <div>
                                            <strong>{h.campo}</strong>:{' '}
                                            {String(h.valor_anterior ?? '—')} →{' '}
                                            {String(h.valor_nuevo ?? '—')}
                                        </div>
                                        <div className="task-meta">
                                            Tarea: {nombreTareaPorId(h.tarea_id)} ·{' '}
                                            {new Date(h.fecha_cambio).toLocaleString()}
                                        </div>
                                    </div>
                                ))
                            )}
                        </aside>
                    </div>
                ) : (
                    <div className="workspace-grid">
                        <section className="card">
                            <div className="progress-header">
                                <h2>Tareas ({tareasFiltradas.length})</h2>
                                <span className="progress-pct">{porcentajeProgreso}%</span>
                            </div>

                            <div className="progress-track">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${porcentajeProgreso}%` }}
                                />
                            </div>

                            {mostrarFormTarea && (
                                <form onSubmit={handleCrearTarea} className="form-box">
                                    <div className="form-row-2">
                                        <select
                                            className="select-sm"
                                            value={nuevaTarea.materia_id}
                                            onChange={(e) =>
                                                setNuevaTarea({
                                                    ...nuevaTarea,
                                                    materia_id: e.target.value
                                                })
                                            }
                                            required
                                        >
                                            {materias.map((mat) => (
                                                <option key={mat.id} value={mat.id}>
                                                    {mat.nombre}
                                                </option>
                                            ))}
                                        </select>

                                        <input
                                            type="datetime-local"
                                            className="input-sm"
                                            value={nuevaTarea.fecha_entrega}
                                            onChange={(e) =>
                                                setNuevaTarea({
                                                    ...nuevaTarea,
                                                    fecha_entrega: e.target.value
                                                })
                                            }
                                        />
                                    </div>

                                    <input
                                        type="text"
                                        className="input-sm"
                                        placeholder="Título de la tarea"
                                        value={nuevaTarea.titulo}
                                        onChange={(e) =>
                                            setNuevaTarea({ ...nuevaTarea, titulo: e.target.value })
                                        }
                                        required
                                    />

                                    <textarea
                                        className="textarea-sm"
                                        placeholder="Descripción (opcional)"
                                        rows={2}
                                        value={nuevaTarea.descripcion}
                                        onChange={(e) =>
                                            setNuevaTarea({
                                                ...nuevaTarea,
                                                descripcion: e.target.value
                                            })
                                        }
                                    />

                                    <div className="form-row-2">
                                        <select
                                            className="select-sm"
                                            value={nuevaTarea.prioridad}
                                            onChange={(e) =>
                                                setNuevaTarea({
                                                    ...nuevaTarea,
                                                    prioridad: e.target.value
                                                })
                                            }
                                        >
                                            {PRIORIDADES.map((prio) => (
                                                <option key={prio} value={prio}>
                                                    Prioridad: {prio}
                                                </option>
                                            ))}
                                        </select>

                                        <select
                                            className="select-sm"
                                            value={nuevaTarea.estado}
                                            onChange={(e) =>
                                                setNuevaTarea({
                                                    ...nuevaTarea,
                                                    estado: e.target.value
                                                })
                                            }
                                        >
                                            {ESTADOS.map((est) => (
                                                <option key={est} value={est}>
                                                    {est}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <button type="submit" className="btn btn-primary">
                                        Guardar tarea
                                    </button>
                                </form>
                            )}

                            {tareasFiltradas.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)' }}>
                                    No hay tareas en este filtro.
                                </p>
                            ) : (
                                <div className="task-list">
                                    {tareasFiltradas.map((tarea) => {
                                        const colorMateria = tarea.materias?.color || '#4f46e5';
                                        const estaCompletada = tarea.estado === 'Completada';
                                        const estaEditando = tareaEditandoId === tarea.id;

                                        return (
                                            <div
                                                key={tarea.id}
                                                className={`task-row ${
                                                    tareaSeleccionadaId === tarea.id ? 'selected' : ''
                                                }`}
                                                style={{
                                                    borderLeftColor: colorMateria,
                                                    flexDirection: estaEditando ? 'column' : 'row',
                                                    alignItems: estaEditando ? 'stretch' : 'center'
                                                }}
                                            >
                                                {estaEditando ? (
                                                    <form
                                                        onSubmit={(e) =>
                                                            handleGuardarEdicionTarea(e, tarea.id)
                                                        }
                                                        style={{
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            gap: '8px'
                                                        }}
                                                    >
                                                        <div className="form-row-2">
                                                            <select
                                                                className="select-sm"
                                                                value={tareaEditForm.materia_id}
                                                                onChange={(e) =>
                                                                    setTareaEditForm({
                                                                        ...tareaEditForm,
                                                                        materia_id: e.target.value
                                                                    })
                                                                }
                                                            >
                                                                {materias.map((mat) => (
                                                                    <option
                                                                        key={mat.id}
                                                                        value={mat.id}
                                                                    >
                                                                        {mat.nombre}
                                                                    </option>
                                                                ))}
                                                            </select>

                                                            <input
                                                                type="datetime-local"
                                                                className="input-sm"
                                                                value={tareaEditForm.fecha_entrega}
                                                                onChange={(e) =>
                                                                    setTareaEditForm({
                                                                        ...tareaEditForm,
                                                                        fecha_entrega: e.target.value
                                                                    })
                                                                }
                                                            />
                                                        </div>

                                                        <input
                                                            type="text"
                                                            className="input-sm"
                                                            value={tareaEditForm.titulo}
                                                            onChange={(e) =>
                                                                setTareaEditForm({
                                                                    ...tareaEditForm,
                                                                    titulo: e.target.value
                                                                })
                                                            }
                                                            required
                                                        />

                                                        <textarea
                                                            className="textarea-sm"
                                                            rows={2}
                                                            value={tareaEditForm.descripcion}
                                                            onChange={(e) =>
                                                                setTareaEditForm({
                                                                    ...tareaEditForm,
                                                                    descripcion: e.target.value
                                                                })
                                                            }
                                                        />

                                                        <div className="form-row-2">
                                                            <select
                                                                className="select-sm"
                                                                value={tareaEditForm.prioridad}
                                                                onChange={(e) =>
                                                                    setTareaEditForm({
                                                                        ...tareaEditForm,
                                                                        prioridad: e.target.value
                                                                    })
                                                                }
                                                            >
                                                                {PRIORIDADES.map((prio) => (
                                                                    <option key={prio} value={prio}>
                                                                        Prioridad: {prio}
                                                                    </option>
                                                                ))}
                                                            </select>

                                                            <select
                                                                className="select-sm"
                                                                value={tareaEditForm.estado}
                                                                onChange={(e) =>
                                                                    setTareaEditForm({
                                                                        ...tareaEditForm,
                                                                        estado: e.target.value
                                                                    })
                                                                }
                                                            >
                                                                {ESTADOS.map((est) => (
                                                                    <option key={est} value={est}>
                                                                        {est}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </div>

                                                        <div
                                                            style={{
                                                                display: 'flex',
                                                                gap: '8px',
                                                                justifyContent: 'flex-end'
                                                            }}
                                                        >
                                                            <button
                                                                type="submit"
                                                                className="btn btn-primary"
                                                            >
                                                                Guardar cambios
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn"
                                                                onClick={() => setTareaEditandoId(null)}
                                                            >
                                                                Cancelar
                                                            </button>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <>
                                                        <div
                                                            className="task-main"
                                                            onClick={() =>
                                                                handleSeleccionarTarea(tarea.id)
                                                            }
                                                        >
                                                            <div
                                                                className={`task-title ${
                                                                    estaCompletada ? 'done' : ''
                                                                }`}
                                                            >
                                                                {tarea.titulo}
                                                            </div>
                                                            <div className="task-meta">
                                                                {tarea.materias?.nombre ||
                                                                    `Materia #${tarea.materia_id}`}{' '}
                                                                · Prioridad: {tarea.prioridad}
                                                            </div>
                                                            {tarea.descripcion && (
                                                                <div className="task-meta">
                                                                    {tarea.descripcion}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="task-controls">
                                                            <select
                                                                className="select-sm"
                                                                value={tarea.estado}
                                                                onChange={(e) =>
                                                                    handleCambiarEstado(
                                                                        tarea.id,
                                                                        e.target.value
                                                                    )
                                                                }
                                                            >
                                                                {ESTADOS.map((est) => (
                                                                    <option key={est} value={est}>
                                                                        {est}
                                                                    </option>
                                                                ))}
                                                            </select>

                                                            <button
                                                                type="button"
                                                                className="btn"
                                                                onClick={() =>
                                                                    iniciarEdicionTarea(tarea)
                                                                }
                                                            >
                                                                Editar
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="btn-danger-ghost"
                                                                onClick={() =>
                                                                    handleEliminarTarea(tarea.id)
                                                                }
                                                            >
                                                                Eliminar
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <aside className="card">
                            <h2 style={{ marginTop: 0 }}>Detalle de tarea</h2>

                            {!detalle ? (
                                <p style={{ color: 'var(--text-secondary)' }}>
                                    Selecciona una tarea para ver sus notas e historial.
                                </p>
                            ) : (
                                <div>
                                    <div style={{ marginBottom: '18px' }}>
                                        <h3 style={{ margin: '0 0 6px' }}>{detalle.tarea.titulo}</h3>
                                        <p
                                            style={{
                                                margin: 0,
                                                fontSize: '0.86rem',
                                                color: 'var(--text-secondary)'
                                            }}
                                        >
                                            <strong>Materia:</strong>{' '}
                                            {detalle.tarea.materias?.nombre || '—'} ·{' '}
                                            <strong>Estado:</strong> {detalle.tarea.estado} ·{' '}
                                            <strong>Prioridad:</strong> {detalle.tarea.prioridad}
                                        </p>
                                        {detalle.tarea.descripcion && (
                                            <p style={{ margin: '8px 0 0', fontSize: '0.9rem' }}>
                                                {detalle.tarea.descripcion}
                                            </p>
                                        )}
                                    </div>

                                    <div style={{ marginBottom: '20px' }}>
                                        <h3 style={{ margin: '0 0 10px' }}>
                                            Notas ({detalle.notas.length})
                                        </h3>

                                        <form onSubmit={handleCrearNota} className="form-box">
                                            <input
                                                type="text"
                                                className="input-sm"
                                                placeholder="Título de la nota"
                                                value={nuevaNota.titulo}
                                                onChange={(e) =>
                                                    setNuevaNota({
                                                        ...nuevaNota,
                                                        titulo: e.target.value
                                                    })
                                                }
                                                required
                                            />
                                            <textarea
                                                className="textarea-sm"
                                                placeholder="Contenido o apuntes..."
                                                rows={2}
                                                value={nuevaNota.contenido}
                                                onChange={(e) =>
                                                    setNuevaNota({
                                                        ...nuevaNota,
                                                        contenido: e.target.value
                                                    })
                                                }
                                            />
                                            <input
                                                type="text"
                                                className="input-sm"
                                                placeholder="Etiquetas (ej. SQL, Examen)"
                                                value={nuevaNota.etiquetasTexto}
                                                onChange={(e) =>
                                                    setNuevaNota({
                                                        ...nuevaNota,
                                                        etiquetasTexto: e.target.value
                                                    })
                                                }
                                            />
                                            <button type="submit" className="btn btn-primary">
                                                Agregar nota
                                            </button>
                                        </form>

                                        {detalle.notas.map((nota) => (
                                            <div key={nota._id} className="note-item">
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        gap: '8px'
                                                    }}
                                                >
                                                    <strong>{nota.titulo}</strong>
                                                    <button
                                                        type="button"
                                                        className="btn-danger-ghost"
                                                        onClick={() => handleEliminarNota(nota._id)}
                                                    >
                                                        Borrar
                                                    </button>
                                                </div>

                                                {nota.contenido && (
                                                    <p style={{ margin: '6px 0', fontSize: '0.88rem' }}>
                                                        {nota.contenido}
                                                    </p>
                                                )}

                                                {Array.isArray(nota.etiquetas) &&
                                                    nota.etiquetas.length > 0 && (
                                                        <div>
                                                            {nota.etiquetas.map((tag, i) => (
                                                                <span key={i} className="tag-chip">
                                                                    {tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}

                                                <div style={{ marginTop: '8px' }}>
                                                    {(nota.checklist || []).map((item, idx) => (
                                                        <label
                                                            key={idx}
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '6px',
                                                                fontSize: '0.84rem',
                                                                marginBottom: '4px',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={Boolean(item.completado)}
                                                                onChange={() =>
                                                                    handleToggleChecklist(
                                                                        nota,
                                                                        idx
                                                                    )
                                                                }
                                                            />
                                                            {item.texto}
                                                        </label>
                                                    ))}

                                                    <form
                                                        onSubmit={(e) =>
                                                            handleAgregarPasoChecklist(e, nota)
                                                        }
                                                        style={{
                                                            display: 'flex',
                                                            gap: '6px',
                                                            marginTop: '6px'
                                                        }}
                                                    >
                                                        <input
                                                            type="text"
                                                            className="input-sm"
                                                            placeholder="Nuevo paso de checklist..."
                                                            value={nuevoPasoChecklist[nota._id] || ''}
                                                            onChange={(e) =>
                                                                setNuevoPasoChecklist((prev) => ({
                                                                    ...prev,
                                                                    [nota._id]: e.target.value
                                                                }))
                                                            }
                                                        />
                                                        <button type="submit" className="btn">
                                                            +
                                                        </button>
                                                    </form>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div>
                                        <h3 style={{ margin: '0 0 10px' }}>
                                            Historial de cambios ({detalle.historial.length})
                                        </h3>
                                        {detalle.historial.length === 0 ? (
                                            <p
                                                style={{
                                                    color: 'var(--text-secondary)',
                                                    fontSize: '0.86rem'
                                                }}
                                            >
                                                Sin cambios registrados aún.
                                            </p>
                                        ) : (
                                            detalle.historial.map((h) => (
                                                <div key={h._id} className="history-item">
                                                    <strong>{h.campo}</strong>:{' '}
                                                    {String(h.valor_anterior ?? '—')} →{' '}
                                                    {String(h.valor_nuevo ?? '—')}
                                                    <div
                                                        style={{
                                                            color: 'var(--text-secondary)',
                                                            fontSize: '0.76rem',
                                                            marginTop: '2px'
                                                        }}
                                                    >
                                                        {new Date(h.fecha_cambio).toLocaleString()}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </aside>
                    </div>
                )}
            </main>
        </div>
    );
}