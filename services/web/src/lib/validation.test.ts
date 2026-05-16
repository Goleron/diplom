import { describe, expect, it } from 'vitest'
import {
  email,
  intPositive,
  minLength,
  numberMin,
  numberPositive,
  phone,
  required,
  validateClientForm,
  validateDeliveryForm,
  validateEmployeeForm,
  validateEncashmentForm,
  validateInventoryItemForm,
  validateInventorySnapshotForm,
  validateLoginForm,
  validateOrderForm,
  validatePharmacyForm,
  validatePharmacyPlanForm,
  validateProductForm,
  validatePurchaseOrderForm,
  validateRegisterForm,
  validateShiftForm,
  validateSupplierForm,
} from './validation'

describe('required', () => {
  it('отклоняет null и пустую строку', () => {
    expect(required(null, 'Поле')).toBe('Поле обязательно')
    expect(required('  ', 'Имя')).toBe('Имя не может быть пустым')
  })

  it('принимает непустую строку', () => {
    expect(required('a')).toBeNull()
  })
})

describe('email', () => {
  it('принимает корректный email', () => {
    expect(email('user@example.com')).toBeNull()
  })

  it('отклоняет пустой и неверный формат', () => {
    expect(email('')).toBe('Email обязателен')
    expect(email('bad')).toBe('Некорректный email')
  })
})

describe('minLength', () => {
  it('проверяет минимальную длину', () => {
    expect(minLength('12345', 6, 'Пароль')).toBe('Пароль не менее 6 символов')
    expect(minLength('123456', 6, 'Пароль')).toBeNull()
  })
})

describe('numberMin', () => {
  it('принимает число и строку не ниже min', () => {
    expect(numberMin(0, 0, 'Цена')).toBeNull()
    expect(numberMin('10.5', 10, 'Цена')).toBeNull()
  })

  it('отклоняет NaN и значения ниже min', () => {
    expect(numberMin('x', 0, 'Цена')).toContain('число')
    expect(numberMin(-1, 0, 'Цена')).toContain('не может быть меньше')
  })
})

describe('numberPositive', () => {
  it('отклоняет ноль', () => {
    expect(numberPositive(0, 'Кол-во')).not.toBeNull()
  })

  it('принимает положительное', () => {
    expect(numberPositive(0.001, 'Кол-во')).toBeNull()
  })
})

describe('intPositive', () => {
  it('требует целое >= 1', () => {
    expect(intPositive(0, 'Количество')).not.toBeNull()
    expect(intPositive(1.5, 'Количество')).not.toBeNull()
    expect(intPositive(2, 'Количество')).toBeNull()
  })
})

describe('phone', () => {
  it('пропускает пустое', () => {
    expect(phone('')).toBeNull()
    expect(phone(undefined)).toBeNull()
  })

  it('принимает 10–11 цифр', () => {
    expect(phone('+7 (999) 123-45-67')).toBeNull()
    expect(phone('89991234567')).toBeNull()
  })

  it('отклоняет неверную длину и символы', () => {
    expect(phone('123')).not.toBeNull()
    expect(phone('abc')).not.toBeNull()
  })
})

describe('validatePharmacyForm', () => {
  it('требует название', () => {
    expect(
      validatePharmacyForm({
        name: '',
        status: 'active',
      }),
    ).not.toBeNull()
  })

  it('принимает корректные данные', () => {
    expect(
      validatePharmacyForm({
        name: 'Аптека 1',
        status: 'active',
      }),
    ).toBeNull()
  })

  it('отклоняет неверный статус', () => {
    expect(
      validatePharmacyForm({
        name: 'Аптека',
        status: 'weird',
      }),
    ).toBe('Недопустимый статус')
  })
})

describe('validateProductForm', () => {
  it('требует имя и штрихкод', () => {
    expect(
      validateProductForm({ name: '', barcode: '1', default_price: 0 }),
    ).not.toBeNull()
  })

  it('требует цену >= 0', () => {
    expect(
      validateProductForm({ name: 'X', barcode: '1', default_price: -1 }),
    ).not.toBeNull()
  })

  it('принимает цену как строку', () => {
    expect(
      validateProductForm({ name: 'X', barcode: '1', default_price: '99.99' }),
    ).toBeNull()
  })
})

describe('validateClientForm', () => {
  it('требует ФИО', () => {
    expect(validateClientForm({ full_name: '' })).not.toBeNull()
  })

  it('проверяет email при заполнении', () => {
    expect(
      validateClientForm({ full_name: 'Иван', email: 'bad' }),
    ).not.toBeNull()
  })
})

describe('validateSupplierForm', () => {
  it('требует название', () => {
    expect(validateSupplierForm({ name: '' })).not.toBeNull()
  })
})

describe('validateEmployeeForm', () => {
  it('требует ФИО и роль', () => {
    expect(
      validateEmployeeForm({ full_name: '', role_slug: 'cashier' }),
    ).not.toBeNull()
  })
})

describe('validateOrderForm', () => {
  it('требует аптеку и позиции', () => {
    expect(
      validateOrderForm({ pharmacy_id: 0, items: [] }),
    ).toBe('Выберите аптеку')
    expect(
      validateOrderForm({
        pharmacy_id: 1,
        items: [],
      }),
    ).toBe('Добавьте хотя бы один товар')
  })

  it('принимает корректный заказ', () => {
    expect(
      validateOrderForm({
        pharmacy_id: 1,
        items: [{ product_id: 1, quantity: 2, price: '10' }],
      }),
    ).toBeNull()
  })
})

describe('validatePurchaseOrderForm', () => {
  it('требует поставщика, дату и позиции', () => {
    expect(
      validatePurchaseOrderForm({
        supplier_id: 0,
        order_date: '',
        items: [],
      }),
    ).toBe('Выберите поставщика')
  })
})

describe('validateDeliveryForm', () => {
  it('требует заявку и аптеку', () => {
    expect(
      validateDeliveryForm({ purchase_order_id: 0, pharmacy_id: 1 }),
    ).toBe('Выберите заявку на закупку')
    expect(
      validateDeliveryForm({ purchase_order_id: 1, pharmacy_id: 0 }),
    ).toContain('аптеку прихода')
  })
})

describe('validateEncashmentForm', () => {
  it('требует аптеку и сумму > 0', () => {
    expect(
      validateEncashmentForm({ pharmacy_id: 0, amount: 100 }),
    ).toBe('Выберите аптеку')
    expect(
      validateEncashmentForm({ pharmacy_id: 1, amount: 0 }),
    ).toContain('сумму')
  })
})

describe('validatePharmacyPlanForm', () => {
  it('проверяет год и месяц', () => {
    expect(
      validatePharmacyPlanForm({
        year: 1999,
        month: null,
        plan_amount: 0,
      }),
    ).toContain('Год')
    expect(
      validatePharmacyPlanForm({
        year: 2025,
        month: 13,
        plan_amount: 0,
      }),
    ).toContain('Месяц')
  })

  it('принимает корректный план', () => {
    expect(
      validatePharmacyPlanForm({
        year: 2025,
        month: 3,
        plan_amount: '1000',
      }),
    ).toBeNull()
  })
})

describe('validateShiftForm', () => {
  it('требует аптеку', () => {
    expect(validateShiftForm({ pharmacy_id: 0 })).toBe('Выберите аптеку')
  })
})

describe('validateLoginForm', () => {
  it('требует email и пароль', () => {
    expect(validateLoginForm({ email: '', password: 'x' })).not.toBeNull()
    expect(validateLoginForm({ email: 'a@b.c', password: '' })).toBe('Введите пароль')
  })
})

describe('validateRegisterForm', () => {
  it('требует ФИО, email и пароль 6+ символов', () => {
    expect(
      validateRegisterForm({
        full_name: 'Иван',
        email: 'a@b.c',
        password: '12345',
      }),
    ).not.toBeNull()
  })
})

describe('validateInventoryItemForm', () => {
  it('требует fact_qty >= 0', () => {
    expect(validateInventoryItemForm({ product_id: 1, fact_qty: -1 })).not.toBeNull()
    expect(validateInventoryItemForm({ product_id: 1, fact_qty: 0 })).toBeNull()
  })
})

describe('validateInventorySnapshotForm', () => {
  it('требует аптеку', () => {
    expect(validateInventorySnapshotForm({ pharmacy_id: 0 })).toBe('Выберите аптеку')
  })
})
