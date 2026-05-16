/**
 * Простые правила валидации для форм.
 * Возвращают текст ошибки или пустую строку, если значение корректно.
 */

/** Email: не пусто, формат xxx@yyy.zz */
export function validateEmail(value) {
  const v = (value || '').trim()
  if (!v) return 'Введите email'
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!re.test(v)) return 'Некорректный формат email'
  return ''
}

/** Пароль: не пусто, минимум 1 символ (для демо); можно усилить до 6+ */
export function validatePassword(value, minLength = 1) {
  const v = value ?? ''
  if (v.length < minLength) return minLength > 1 ? `Минимум ${minLength} символов` : 'Введите пароль'
  return ''
}

/** Название / обязательное поле: не пусто */
export function validateRequired(value, fieldName = 'Поле') {
  const v = (value ?? '').toString().trim()
  if (!v) return `${fieldName} обязательно`
  return ''
}

/** Телефон РФ: если заполнено — только цифры, 10 или 11 цифр (7/8 + 10) */
export function validatePhoneRu(value) {
  const v = (value ?? '').trim()
  if (!v) return ''
  const digits = v.replace(/\D/g, '')
  if (digits.length < 10) return 'Введите не менее 10 цифр'
  if (digits.length > 11) return 'Слишком длинный номер'
  if (digits.length === 11 && digits[0] !== '7' && digits[0] !== '8') return 'Номер должен начинаться с 7 или 8'
  return ''
}

/** Штрихкод: только цифры, длина 8–14 (EAN-8, EAN-13 и т.д.) */
export function validateBarcode(value) {
  const v = (value ?? '').trim()
  if (!v) return 'Введите штрихкод'
  if (!/^\d+$/.test(v)) return 'Только цифры'
  if (v.length < 8 || v.length > 14) return 'Длина штрихкода 8–14 цифр'
  return ''
}

/** Сумма: число больше нуля */
export function validateAmount(value) {
  const v = (value ?? '').toString().trim()
  if (!v) return 'Введите сумму'
  const num = parseFloat(v.replace(/,/, '.'))
  if (Number.isNaN(num)) return 'Некорректное число'
  if (num <= 0) return 'Сумма должна быть больше нуля'
  return ''
}
