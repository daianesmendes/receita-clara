import Pilula from './Pilula'
import { unidadesDesenhaveis } from '../lib/marcar'

// "2 comprimidos" vira dois desenhos; "1 e ½" vira um desenho inteiro e meio desenho.
// Quem não lê conta os desenhos.
export default function Quantidade({ med, tamanho = 44 }) {
  const n = unidadesDesenhaveis(med)
  const desenho = (chave, rotulo) => (
    <Pilula key={chave} forma={med.forma} formato={med.formato} cor={med.cor} tamanho={tamanho} rotulo={rotulo} />
  )
  if (n === null) return desenho('um', med.nome)
  const inteiros = Math.floor(n)
  const meio = n % 1 !== 0
  const rotulo = `${med.nome}: ${med.quantidade_por_dose || n}`
  return (
    <span className="qt" role="img" aria-label={rotulo}>
      {Array.from({ length: inteiros }, (_, i) => desenho(i))}
      {meio && (
        <span className="qt-meio" style={{ width: tamanho / 2, height: tamanho, '--corte': med.forma === 'capsula' || med.formato === 'comprido' ? '30%' : '17%' }}>
          {desenho('meio')}
        </span>
      )}
    </span>
  )
}
