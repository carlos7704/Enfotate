import Ondula from '../Ondula.jsx'
import { useEffect, useRef, useState } from 'react'
import { estaSilenciado, fijarSilencio, sfx } from '../sonido.js'
import { textoFlotante } from '../efectos.js'
import Contador from '../Contador.jsx'
import LlamaViva from './LlamaViva.jsx'
import Icono from '../Icono.jsx'
import { t } from '../idioma.js'
import { apariencia, sinMovimiento } from '../apariencia.js'

const SECCIONES = [
  ['inicio', 'Estudiar', 'inicio'],
  ['pendientes', 'Planear', 'lista'],
  ['logros', 'Logros', 'logros'],
  ['mascota', 'Mascota', 'estrella'],
  ['tienda', 'Tienda', 'tienda'],
  ['metricas', 'Métricas', 'grafica'],
  ['bloqueos', 'Prohibidos', 'prohibido'],
  ['ajustes', 'Ajustes', 'engrane'],
]

export default function Encabezado({ perfil, vista, setVista, enSesion, conectado, pedirSalir }) {
  const [silencio, setSilencio] = useState(estaSilenciado())
  const [sube, setSube] = useState(false)
  // Barra lateral: de fábrica se abre y cierra con ☰ (y recuerda cómo la dejaste);
  // en Ajustes → Imagen puede quedar fija con nombres. Nunca se abre sola.
  const [fija, setFija] = useState(() => apariencia().barra_fija === 1)
  const [abierta, setAbierta] = useState(() => localStorage.getItem('barra_abierta') === '1')
  const [globo, setGlobo] = useState(null)
  useEffect(() => {
    const leer = () => setFija(apariencia().barra_fija === 1)
    window.addEventListener('apariencia', leer)
    return () => window.removeEventListener('apariencia', leer)
  }, [])
  const monedasRef = useRef(null)
  const saldoAnterior = useRef(null)

  // Cuando cambian tus monedas, el contador rebota y muestra la diferencia.
  useEffect(() => {
    if (!perfil) return
    const antes = saldoAnterior.current
    if (antes !== null && perfil.saldo !== antes) {
      const diferencia = perfil.saldo - antes
      textoFlotante(monedasRef.current, `${diferencia > 0 ? '+' : ''}${diferencia}`, diferencia > 0 ? 'bueno' : 'malo')
      setSube(true)
      setTimeout(() => setSube(false), 500)
    }
    saldoAnterior.current = perfil.saldo
  }, [perfil])

  const progreso = perfil
    ? (100 * (perfil.xp - perfil.xp_nivel_actual)) / (perfil.xp_siguiente_nivel - perfil.xp_nivel_actual)
    : 0

  function alternarSonido() {
    const nuevo = !silencio
    fijarSilencio(nuevo)
    setSilencio(nuevo)
    if (!nuevo) sfx('ok')
  }

  const conLateral = !enSesion && vista !== 'menu'
  const estaAbierta = abierta
  // Lo que ocupa la barra va en el body para que el contenido le deje espacio.
  useEffect(() => {
    document.body.classList.toggle('barra-fija', fija)
    document.body.classList.toggle('barra-abierta', estaAbierta)
  }, [fija, estaAbierta])

  // Fija con nombres: si un nombre no cabe bajo su icono (pasa en otros idiomas),
  // al pasar el cursor se desliza suave para leerlo completo. Aquí se mide cuánto sobra.
  useEffect(() => {
    if (!fija || !conLateral) return
    const medir = () => {
      document.querySelectorAll('.lateral .rotulo').forEach((r) => {
        const caja = r.parentElement
        const ancho = caja.getBoundingClientRect().width
        const corre = r.scrollWidth > ancho + 1
        const sobra = Math.ceil(r.scrollWidth - (ancho - 6)) // 3 px de orilla a cada lado
        caja.classList.toggle('corre', corre)
        caja.style.setProperty('--corre', `${-sobra}px`)
        caja.style.setProperty('--corre-dura', `${(0.5 + sobra / 40).toFixed(2)}s`)
      })
    }
    const tarde = () => setTimeout(medir, 450)
    medir()
    document.fonts?.ready.then(medir)
    window.addEventListener('idioma', tarde)
    window.addEventListener('resize', medir)
    return () => {
      window.removeEventListener('idioma', tarde)
      window.removeEventListener('resize', medir)
    }
  }, [fija, conLateral, estaAbierta])

  function alternarBarra() {
    const nueva = !abierta
    const app = document.querySelector('.app.con-lateral')
    const partes = app ? [...app.querySelectorAll(':scope > header, :scope > main, :scope > .banda-linea-base')] : []
    const antes = partes.map((el) => el.getBoundingClientRect().left)
    // Se aplica ya (sin esperar a React) para medir dónde queda el contenido y deslizarlo.
    document.body.classList.toggle('barra-abierta', nueva)
    if (!sinMovimiento()) {
      partes.forEach((el, i) => {
        const dx = antes[i] - el.getBoundingClientRect().left
        if (Math.abs(dx) < 1) return
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], {
          duration: nueva ? 380 : 280,
          easing: nueva ? 'cubic-bezier(.22, 1, .36, 1)' : 'cubic-bezier(.5, 0, .75, 0)',
        })
      })
    }
    setAbierta(nueva)
    setGlobo(null)
    localStorage.setItem('barra_abierta', nueva ? '1' : '0')
  }

  function mostrarGlobo(e) {
    const b = e.target.closest('button[data-nombre]')
    if (!b || estaAbierta || fija) return setGlobo(null)
    const r = b.getBoundingClientRect()
    setGlobo({ texto: b.dataset.nombre, y: r.top + r.height / 2 })
  }
  return (
    <>
      {/* La barra siempre existe y entra o sale deslizándose, para que el cambio
          entre sesión y menú no dé un salto. Escondida no se puede usar (inert). */}
      {(
        <aside
          className={`lateral ${conLateral ? '' : 'escondida'} ${fija ? 'fija' : ''} ${estaAbierta ? 'abierta' : ''}`}
          inert={!conLateral}
          aria-hidden={!conLateral}
          onPointerOver={mostrarGlobo}
          onPointerLeave={() => setGlobo(null)}
        >
          <div className="lateral-dentro">
          <div className="tope">
            <button
              className="boton-barra"
              data-sfx="tab"
              aria-expanded={estaAbierta}
              title={estaAbierta ? t('Cerrar la barra') : t('Abrir la barra')}
              onClick={alternarBarra}
            >
              <i />
            </button>
            <button className="marca" data-sfx="tab" title={t('Volver al menú principal')} onClick={() => setVista('menu')}>
              <span className="marca-carta"><Ondula texto="ENFÓCATE" retraso={110} /></span>
            </button>
          </div>
          <nav>
            {SECCIONES.map(([id, nombre, icono]) => (
              <button key={id} data-sfx="tab" data-nombre={t(nombre)} aria-label={t(nombre)} className={vista === id ? 'activo' : ''} onClick={() => setVista(id)}>
                <Icono nombre={icono} tamano={30} />
                <span><i className="rotulo">{t(nombre)}</i></span>
              </button>
            ))}
          </nav>
          <button className="boton-salir" data-sfx="tab" data-nombre={t('Salir')} aria-label={t('Salir')} onClick={pedirSalir}>
            <Icono nombre="salir" tamano={30} />
            <span><i className="rotulo">{t('Salir')}</i></span>
          </button>
          </div>
        </aside>
      )}
      {globo && conLateral && <div className="globo-barra" style={{ top: globo.y }}>{globo.texto}</div>}
      <header className="encabezado">
        {!conLateral && vista !== 'menu' && (
          <button
            className="marca"
            data-sfx="tab"
            disabled={enSesion}
            title={enSesion ? undefined : t('Volver al menú principal')}
            onClick={() => setVista('menu')}
          >
            <span className="marca-carta"><Ondula texto="ENFÓCATE" retraso={110} /></span>
          </button>
        )}
        {!conectado && <span className="desconectado">{t('Sin conexión')}</span>}
        {perfil && (
          <div className="stats">
            <span className={`stat racha ${perfil.racha > 0 ? 'viva' : ''}`} title={t('Racha de días. Bono: +{n}%', { n: Math.round(perfil.bono_racha * 100) })}>
              {perfil.racha > 0 ? <LlamaViva dias={perfil.racha} peligro={perfil.racha_en_peligro} tamano={32} centrada /> : <Icono nombre="llama_gris" tamano={26} />}
              <Contador valor={perfil.racha} />
            </span>
            <span ref={monedasRef} className={`stat monedas ${sube ? 'sube' : ''}`} title={t('Monedas')}>
              <Icono nombre="moneda" tamano={26} />
              <Contador valor={perfil.saldo} duracion={900} sonido={!enSesion} />
            </span>
            <span className="stat nivel" title={`${perfil.xp} XP`}>
              <Icono nombre="rayo" tamano={26} />
              <span className="nivel-texto">{t('Nv {n}', { n: perfil.nivel })}</span>
              <span className="barra-xp">
                <span style={{ width: `${progreso}%` }} />
              </span>
            </span>
            <button
              className="boton-icono"
              data-sfx="ninguno"
              onClick={alternarSonido}
              title={silencio ? t('Activar sonidos') : t('Silenciar sonidos (el screamer sigue sonando)')}
            >
              <Icono nombre={silencio ? 'silencio' : 'sonido'} tamano={22} />
            </button>
          </div>
        )}
      </header>
    </>
  )
}
