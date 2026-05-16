import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../lib/api'
import { printHtml } from '../lib/print'
import Modal from '../components/Modal'
import '../styles/forms.css'
import './CashRegisterPage.css'

interface LayoutContext {
  user?: { roleSlug: string }
}

interface Pharmacy {
  id: number
  name: string
}

interface Product {
  id: number
  name: string
  barcode: string
  unit: string
  default_price: string
  requires_prescription?: boolean
}

interface CartItem {
  product_id: number
  name: string
  barcode: string
  quantity: number
  price: string
  requires_prescription?: boolean
  prescription_doctor?: string
  prescription_date?: string
  prescription_number?: string
}

export default function CashRegisterPage() {
  const { user } = useOutletContext<LayoutContext>()
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [barcodeInput, setBarcodeInput] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const isCashier = user?.roleSlug === 'cashier'

  const [prescriptionModal, setPrescriptionModal] = useState<{
    product: Product
    quantity: number
    price: string
  } | null>(null)
  const [prescriptionDoctor, setPrescriptionDoctor] = useState('')
  const [prescriptionDate, setPrescriptionDate] = useState('')
  const [prescriptionNumber, setPrescriptionNumber] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api<{ data: Pharmacy[] }>('/users/me/pharmacies')
        if (res.data?.length) {
          setPharmacies(res.data)
          if (isCashier && res.data.length === 1) {
            setPharmacyId(res.data[0].id)
          }
          return
        }
      } catch {
        // ignore
      }
      if (!isCashier) {
        try {
          const res = await api<{ data: Pharmacy[] }>('/pharmacies')
          setPharmacies(res.data || [])
        } catch {
          setPharmacies([])
        }
      }
    }
    load()
  }, [isCashier])

  const addByBarcode = async () => {
    const code = barcodeInput.replace(/\D/g, '')
    if (code.length !== 13) {
      setError('Введите код из 13 цифр (штрихкод)')
      return
    }
    setError('')
    try {
      const product = await api<Product>(`/products/barcode/${code}`)
      if (product.requires_prescription && isCashier) {
        setError('Кассир не может продавать рецептурный товар. Обратитесь к фармацевту.')
        return
      }
      if (product.requires_prescription) {
        setPrescriptionModal({
          product,
          quantity: 1,
          price: product.default_price,
        })
        setPrescriptionDoctor('')
        setPrescriptionDate(new Date().toISOString().slice(0, 10))
        setPrescriptionNumber('')
        setBarcodeInput('')
        return
      }
      addToCart(product.id, product.name, product.barcode, 1, product.default_price, false)
      setBarcodeInput('')
    } catch {
      setError('Товар с таким штрихкодом не найден')
    }
  }

  const addToCart = (
    product_id: number,
    name: string,
    barcode: string,
    quantity: number,
    price: string,
    requires_prescription: boolean,
    prescription?: { doctor: string; date: string; number: string }
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => {
        if (requires_prescription && prescription) {
          return i.product_id === product_id && i.requires_prescription
            && i.prescription_number === prescription.number
        }
        return i.product_id === product_id && !i.requires_prescription
      })
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity }
        return next
      }
      return [...prev, {
        product_id,
        name,
        barcode,
        quantity,
        price,
        requires_prescription: requires_prescription || undefined,
        prescription_doctor: prescription?.doctor,
        prescription_date: prescription?.date,
        prescription_number: prescription?.number,
      }]
    })
  }

  const confirmPrescription = () => {
    if (!prescriptionModal) return
    if (!prescriptionDoctor.trim() || !prescriptionDate.trim() || !prescriptionNumber.trim()) {
      setError('Заполните все поля рецепта')
      return
    }
    addToCart(
      prescriptionModal.product.id,
      prescriptionModal.product.name,
      prescriptionModal.product.barcode,
      prescriptionModal.quantity,
      prescriptionModal.price,
      true,
      { doctor: prescriptionDoctor.trim(), date: prescriptionDate, number: prescriptionNumber.trim() }
    )
    setPrescriptionModal(null)
    setBarcodeInput('')
    setError('')
  }

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  const submitOrder = async () => {
    if (!pharmacyId || cart.length === 0) {
      setError('Выберите аптеку и добавьте товары')
      return
    }
    setError('')
    setLoading(true)
    try {
      const items = cart.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        price: i.price,
        prescription_doctor: i.prescription_doctor ?? null,
        prescription_date: i.prescription_date ?? null,
        prescription_number: i.prescription_number ?? null,
      }))
      await api('/orders', {
        method: 'POST',
        body: JSON.stringify({ pharmacy_id: Number(pharmacyId), items }),
      })
      const pharmacyName = pharmacies.find((p) => p.id === pharmacyId)?.name ?? ''
      printReceipt(pharmacyName, items, total)
      setSuccess('Заказ оформлен')
      setCart([])
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка оформления заказа')
    } finally {
      setLoading(false)
    }
  }

  const total = cart.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0)

  const printReceipt = (pharmacyName: string, items: { product_id: number; quantity: number; price: string }[], receiptTotal: number) => {
    const rows = items.map((it, idx) => {
      const name = cart[idx]?.name ?? `Товар #${it.product_id}`
      return `<tr><td>${name}</td><td class="right">${it.quantity}</td><td class="right">${it.price} ₽</td><td class="right">${(parseFloat(it.price) * it.quantity).toFixed(2)} ₽</td></tr>`
    }).join('')
    const now = new Date().toLocaleString('ru-RU')
    printHtml('Чек', `
      <h1>Кассовый чек</h1>
      <p class="meta">${pharmacyName} | ${now}</p>
      <table><thead><tr><th>Товар</th><th class="right">Кол.</th><th class="right">Цена</th><th class="right">Сумма</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="total">Итого: ${receiptTotal.toFixed(2)} ₽</p>
      <div class="signature"><div>Кассир</div><div>Покупатель</div></div>
    `)
  }

  return (
    <div className="cash-register-page animate-fade-in">
      <h1>Касса</h1>
      <div className="cash-register-form">
        {!(isCashier && pharmacies.length === 1) && (
          <div className="form-row">
            <label>Аптека</label>
            {isCashier && pharmacies.length === 0 ? (
              <p className="form-hint">Обратитесь к РГА или администратору для привязки к одной аптеке.</p>
            ) : (
              <select value={pharmacyId} onChange={(e) => setPharmacyId(e.target.value === '' ? '' : Number(e.target.value))}>
                <option value="">— Выберите —</option>
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
          </div>
        )}
        {isCashier && pharmacies.length === 1 && <p className="form-hint">Аптека: {pharmacies[0].name}</p>}
        <div className="form-row barcode-row">
          <label>Код (13 цифр)</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={20}
            placeholder="Штрихкод товара"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value.replace(/\D/g, '').slice(0, 13))}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addByBarcode())}
          />
          <button type="button" className="btn btn-primary" onClick={addByBarcode}>Добавить</button>
        </div>
        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}
      </div>

      <div className="cart-section">
        <h2>Чек</h2>
        {cart.length === 0 ? (
          <p className="cart-empty">Добавьте товары по штрихкоду</p>
        ) : (
          <>
            <table className="cart-table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Кол.</th>
                  <th>Цена</th>
                  <th>Сумма</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((i, idx) => (
                  <tr key={idx}>
                    <td>
                      {i.name}
                      {i.requires_prescription && (
                        <span className="cart-item-rx" title={`Рецепт: ${i.prescription_doctor}, ${i.prescription_date}, №${i.prescription_number}`}>
                          (рецепт)
                        </span>
                      )}
                    </td>
                    <td>{i.quantity}</td>
                    <td>{i.price} ₽</td>
                    <td>{(parseFloat(i.price) * i.quantity).toFixed(2)} ₽</td>
                    <td><button type="button" className="btn-sm" onClick={() => removeFromCart(idx)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="cart-total">Итого: {total.toFixed(2)} ₽</p>
            <button type="button" className="btn btn-primary" onClick={submitOrder} disabled={loading}>
              {loading ? 'Оформление...' : 'Оформить заказ'}
            </button>
          </>
        )}
      </div>

      {prescriptionModal && (
        <Modal title="Данные рецепта" onClose={() => setPrescriptionModal(null)}>
          <p className="prescription-product">{prescriptionModal.product.name}</p>
          <div className="form-group">
            <label>Врач *</label>
            <input value={prescriptionDoctor} onChange={(e) => setPrescriptionDoctor(e.target.value)} placeholder="ФИО врача" />
          </div>
          <div className="form-group">
            <label>Дата выписки *</label>
            <input type="date" value={prescriptionDate} onChange={(e) => setPrescriptionDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Номер рецепта *</label>
            <input value={prescriptionNumber} onChange={(e) => setPrescriptionNumber(e.target.value)} placeholder="Номер рецепта" />
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => setPrescriptionModal(null)}>Отмена</button>
            <button type="button" className="btn btn-primary" onClick={confirmPrescription}>Добавить в чек</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
