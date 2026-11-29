import { useState } from 'react'

function Modal({ visible, titulo, mensaje, onConfirm, onCancel, tipo, inputPlaceholder }) {
  const [valor, setValor] = useState('')

  if (!visible) return null

  function handleConfirm() {
    if (tipo === 'prompt') {
      onConfirm(valor)
      setValor('')
    } else {
      onConfirm()
    }
  }

  function handleCancel() {
    setValor('')
    onCancel()
  }

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <h3 className="modal-titulo">{titulo}</h3>
        <p className="modal-mensaje">{mensaje}</p>
        {tipo === 'prompt' && (
          <input
            className="modal-input"
            value={valor}
            onChange={e => setValor(e.target.value)}
            placeholder={inputPlaceholder || ''}
            autoFocus
          />
        )}
        <div className="modal-acciones">
          <button className="btn btn-outline" onClick={handleCancel}>Cancelar</button>
          <button className={tipo === 'danger' ? 'btn btn-danger' : 'btn btn-primary'} onClick={handleConfirm}>
            {tipo === 'prompt' ? 'Aceptar' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Modal
