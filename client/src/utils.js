// Форматирование дат: в тайм-зоне пользователя и в UTC
export const userTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export function formatLocal(value, withTime = true) {
  if (!value) return '—'
  return new Date(value).toLocaleString('ru-RU', {
    timeZone: userTimeZone(),
    day: '2-digit', month: '2-digit', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function formatUtc(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString('ru-RU', {
    timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }) + ' UTC'
}

export const formatPrice = (value) => `${Number(value).toFixed(2)} руб.`
