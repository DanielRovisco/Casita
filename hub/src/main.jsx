import React from 'react'
import ReactDOM from 'react-dom/client'

// fontes servidas pelo próprio site: sem pedidos a terceiros e sem saltos de layout
import '@fontsource-variable/fraunces/standard.css'
import '@fontsource-variable/fraunces/standard-italic.css'
import '@fontsource-variable/instrument-sans/wght.css'

import './estilos/tokens.css'
import './estilos/base.css'
import './estilos/movimento.css'
import './estilos/estrutura.css'
import './estilos/inicio.css'
import './estilos/sobreposicoes.css'
import './estilos/pergunta.css'

import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
