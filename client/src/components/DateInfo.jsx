import { formatLocal, formatUtc, userTimeZone } from '../utils'

// Дата в тайм-зоне пользователя и в UTC
const DateInfo = ({ label, value }) => (
  <div className="date-info">
    <span className="date-info__label">{label}</span>
    <span title={`Тайм-зона: ${userTimeZone()}`}>{formatLocal(value)} <small>({userTimeZone()})</small></span>
    <span className="muted">{formatUtc(value)}</span>
  </div>
)

export default DateInfo
