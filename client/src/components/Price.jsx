// Объявленная функция с параметром по умолчанию
export default function Price({ value, currency = 'руб.', big = false }) {
  return <span className={big ? 'price price--big' : 'price'}>{Number(value).toFixed(2)} {currency}</span>
}
