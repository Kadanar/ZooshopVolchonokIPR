import { Component } from 'react'

// Сторонний API №1 — Dog CEO (случайное фото собаки). Компонент-класс.
export default class DogPhoto extends Component {
  static defaultProps = { title: 'Питомец дня' }

  state = { url: null, error: false, loading: true }

  componentDidMount() {
    this.load()
  }

  load = async () => {
    this.setState({ loading: true, error: false })
    try {
      const res = await fetch('https://dog.ceo/api/breeds/image/random')
      const data = await res.json()
      this.setState({ url: data.message, loading: false })
    } catch {
      this.setState({ error: true, loading: false })
    }
  }

  render() {
    const { url, error, loading } = this.state
    return (
      <section className="panel">
        <h2>🐶 {this.props.title}</h2>
        {loading && <p className="muted">Загружаем фото…</p>}
        {error && <p className="muted">Сервис Dog CEO сейчас недоступен.</p>}
        {url && !loading && <img src={url} alt="Случайная собака" className="panel__photo" />}
        <button type="button" className="btn btn--ghost btn--small" onClick={this.load}>Другое фото</button>
        <p className="muted small">Источник: dog.ceo API</p>
      </section>
    )
  }
}
