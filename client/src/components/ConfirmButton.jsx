import { Component } from 'react'

// Компонент-класс: кнопка с подтверждением. Первый клик просит подтвердить,
// второй вызывает onConfirm с переданным параметром.
export default class ConfirmButton extends Component {
  static defaultProps = { label: 'Удалить', confirmLabel: 'Точно удалить?', className: 'btn btn--danger btn--small' }

  state = { asking: false }

  handleClick = () => {
    if (this.state.asking) {
      this.setState({ asking: false })
      this.props.onConfirm(this.props.payload)
    } else {
      this.setState({ asking: true })
      this.timer = setTimeout(() => this.setState({ asking: false }), 3000)
    }
  }

  componentWillUnmount() {
    clearTimeout(this.timer)
  }

  render() {
    return (
      <button type="button" className={this.props.className} onClick={this.handleClick}>
        {this.state.asking ? this.props.confirmLabel : this.props.label}
      </button>
    )
  }
}
