import { Component } from 'react'
import { userTimeZone } from '../utils'

// Компонент-класс: часы с тайм-зоной пользователя и временем UTC.
// Демонстрирует state, методы жизненного цикла и обработчик события в классе.
export default class TimeZoneBar extends Component {
  static defaultProps = { showSeconds: true }

  constructor(props) {
    super(props)
    this.state = { now: new Date(), hour12: false }
    this.toggleFormat = this.toggleFormat.bind(this)
  }

  componentDidMount() {
    this.timer = setInterval(() => this.setState({ now: new Date() }), 1000)
  }

  componentWillUnmount() {
    clearInterval(this.timer)
  }

  // обработчик события в компоненте-классе
  toggleFormat() {
    this.setState((s) => ({ hour12: !s.hour12 }))
  }

  render() {
    const { now, hour12 } = this.state
    const opts = { hour: '2-digit', minute: '2-digit', hour12, ...(this.props.showSeconds ? { second: '2-digit' } : {}) }
    const tz = userTimeZone()
    return (
      <div className="tzbar">
        <div className="container tzbar__inner">
          <span>Ваша тайм-зона: <b>{tz}</b></span>
          <span>
            Сегодня {now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })},{' '}
            <time dateTime={now.toISOString()}>{now.toLocaleTimeString('ru-RU', opts)}</time>
          </span>
          <span>UTC: {now.toLocaleTimeString('ru-RU', { ...opts, timeZone: 'UTC' })}</span>
          <button type="button" className="link-button" onClick={this.toggleFormat}>
            {hour12 ? '24-часовой формат' : '12-часовой формат'}
          </button>
        </div>
      </div>
    )
  }
}
