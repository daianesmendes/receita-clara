import { useState } from 'react'
import Pilula from './Pilula'
import { corDoIndice, gerarId } from '../lib/cores'
import { ordemDoDia, DIAS_SEMANA, fraseDoRemedio } from '../lib/horarios'
import { falar, falaDisponivel } from '../lib/fala'
import { QUEM_CONFERIU } from '../lib/compartilhar'

const FORMAS = [
  ['comprimido', 'Comprimido'], ['capsula', 'Cápsula'], ['gotas', 'Gotas'], ['xarope', 'Xarope / líquido'],
  ['inalador', 'Bombinha'], ['spray_nasal', 'Spray nasal'], ['colirio', 'Colírio'], ['injecao', 'Injeção'],
  ['pomada', 'Pomada / creme'], ['sache', 'Sachê / pó'], ['outro', 'Outro'],
]

const CONFIANCA = {
  alta: { rotulo: 'Leitura clara', classe: 'selo-ok' },
  media: { rotulo: 'Confira com atenção', classe: 'selo-atencao' },
  baixa: { rotulo: 'Difícil de ler: confira', classe: 'selo-alerta' },
}

const novoRemedio = (i) => ({
  id: gerarId(), nome: '', principio_ativo: '', dosagem: '', forma: 'comprimido',
  quantidade_por_dose: '1 comprimido', frequencia_texto: '', horarios: ['08:00'], se_necessario: false, intervalo_dias: 1, dia_semana: '',
  uso_continuo: false, duracao_dias: 0, instrucoes: '', confianca: 'alta', motivo_duvida: '',
  trecho_original: '', cor: corDoIndice(i), manual: true,
})

export default function Conferir({ resultado, previa, conferidoInicial, onConfirmar, onVoltar }) {
  const [meds, setMeds] = useState(resultado.medicamentos)
  const [quem, setQuem] = useState(conferidoInicial || '')

  const alterar = (id, campo, valor) =>
    setMeds((lista) => lista.map((m) => (m.id === id ? { ...m, [campo]: valor } : m)))

  const nenhum = meds.length === 0
  const valido = meds.every((m) => m.nome.trim() && (m.se_necessario || m.horarios.length))

  return (
    <section className="conferir">
      <h1>Confira o que foi lido</h1>
      <p className="lead">
        Esta etapa é para <strong>quem lê bem</strong>: familiar, cuidador(a), farmacêutico(a) ou agente de saúde.
        Compare com a receita e corrija o que for preciso. Use 🔊 para ouvir como o app entendeu cada remédio.
      </p>

      {resultado.modoDemonstracao && (
        <div className="alerta alerta-info">
          📦 <strong>Modo demonstração:</strong> o serviço de leitura não respondeu agora, então mostramos uma leitura
          que a IA já tinha feito desta receita de exemplo. Com uma receita nova, tente de novo em instantes.
        </div>
      )}
      {!resultado.eh_receita && (
        <div className="alerta alerta-erro">Essa imagem não parece uma receita médica. Tente outra foto.</div>
      )}
      {resultado.legibilidade !== 'boa' && resultado.eh_receita && (
        <div className="alerta alerta-atencao">
          Parte da receita estava difícil de ler. Os itens marcados em amarelo ou vermelho precisam de atenção.
          Na dúvida, pergunte ao farmacêutico.
        </div>
      )}
      {resultado.observacoes_gerais && <div className="alerta">{resultado.observacoes_gerais}</div>}

      <div className="conferir-grade">
        {previa && (
          <figure className="previa">
            <img src={previa} alt="Foto da receita enviada" />
            <figcaption>Sua receita</figcaption>
          </figure>
        )}

        <div className="lista-conferir">
          {meds.map((m) => (
            <article key={m.id} className={`cartao-edicao confianca-${m.confianca}`}>
              <header>
                <Pilula forma={m.forma} cor={m.cor} tamanho={36} />
                <input
                  className="campo-nome"
                  aria-label="Nome do remédio"
                  value={m.nome}
                  placeholder="Nome do remédio"
                  onChange={(e) => alterar(m.id, 'nome', e.target.value)}
                />
                {!m.manual && CONFIANCA[m.confianca] && <span className={`selo ${CONFIANCA[m.confianca].classe}`}>{CONFIANCA[m.confianca].rotulo}</span>}
                {falaDisponivel && (
                  <button type="button" className="botao-ouvir botao-ouvir-pequeno" aria-label={`Ouvir como o app entendeu ${m.nome}`}
                    onClick={() => falar(fraseDoRemedio(m))}>🔊</button>
                )}
              </header>

              {m.motivo_duvida && <p className="duvida">⚠️ {m.motivo_duvida}</p>}
              {m.trecho_original && (
                <p className="original">Na receita: <q>{m.trecho_original}</q></p>
              )}

              <div className="campos">
                <label>Dosagem
                  <input value={m.dosagem} placeholder="ex.: 50 mg" onChange={(e) => alterar(m.id, 'dosagem', e.target.value)} />
                </label>
                <label>Tipo
                  <select value={m.forma} onChange={(e) => alterar(m.id, 'forma', e.target.value)}>
                    {FORMAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                  </select>
                </label>
                <label>Quanto tomar de cada vez
                  <input value={m.quantidade_por_dose} onChange={(e) => alterar(m.id, 'quantidade_por_dose', e.target.value)} />
                </label>
                <label className="campo-largo">Orientações
                  <input value={m.instrucoes} placeholder="ex.: tomar em jejum" onChange={(e) => alterar(m.id, 'instrucoes', e.target.value)} />
                </label>
              </div>

              <fieldset className="horarios">
                <legend>Horários {m.frequencia_texto && <span className="pequeno">({m.frequencia_texto})</span>}</legend>
                <label className="checkbox">
                  <input type="checkbox" checked={m.se_necessario} onChange={(e) => alterar(m.id, 'se_necessario', e.target.checked)} />
                  Só quando precisar (dor, febre…)
                </label>
                {!m.se_necessario && (
                  <div className="campos campos-ritmo">
                    <label>Com que frequência
                      <select value={[1, 2, 7].includes(m.intervalo_dias || 1) ? m.intervalo_dias || 1 : 'outro'}
                        onChange={(e) => alterar(m.id, 'intervalo_dias', e.target.value === 'outro' ? 3 : Number(e.target.value))}>
                        <option value={1}>Todo dia</option>
                        <option value={2}>Dia sim, dia não</option>
                        <option value={7}>1 vez por semana</option>
                        <option value="outro">A cada tantos dias</option>
                      </select>
                    </label>
                    {![1, 2, 7].includes(m.intervalo_dias || 1) && (
                      <label>A cada quantos dias
                        <input type="number" min="2" max="90" value={m.intervalo_dias}
                          onChange={(e) => alterar(m.id, 'intervalo_dias', Math.max(2, Number(e.target.value) || 2))} />
                      </label>
                    )}
                    {m.intervalo_dias === 7 && (
                      <label>Em qual dia
                        <select value={m.dia_semana || ''} onChange={(e) => alterar(m.id, 'dia_semana', e.target.value)}>
                          <option value="">Qualquer dia</option>
                          {DIAS_SEMANA.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                        </select>
                      </label>
                    )}
                  </div>
                )}
                {!m.se_necessario && (
                  <div className="lista-horarios">
                    {m.horarios.map((h, i) => (
                      <span key={i} className="chip-horario">
                        <input
                          type="time"
                          aria-label={`Horário ${i + 1}`}
                          value={h}
                          onChange={(e) => {
                            const novos = [...m.horarios]
                            novos[i] = e.target.value
                            alterar(m.id, 'horarios', novos)
                          }}
                        />
                        <button type="button" aria-label="Remover horário" onClick={() => alterar(m.id, 'horarios', m.horarios.filter((_, j) => j !== i))}>×</button>
                      </span>
                    ))}
                    <button type="button" className="botao botao-pequeno" onClick={() => alterar(m.id, 'horarios', [...m.horarios, '12:00'])}>+ horário</button>
                  </div>
                )}
              </fieldset>

              <div className="duracao">
                <label className="checkbox">
                  <input type="checkbox" checked={m.uso_continuo} onChange={(e) => alterar(m.id, 'uso_continuo', e.target.checked)} />
                  Uso contínuo
                </label>
                {!m.uso_continuo && (
                  <label>Por quantos dias
                    <input type="number" min="0" max="365" value={m.duracao_dias || ''} placeholder="—"
                      onChange={(e) => alterar(m.id, 'duracao_dias', Number(e.target.value) || 0)} />
                  </label>
                )}
              </div>

              <button type="button" className="link-remover" onClick={() => setMeds((l) => l.filter((x) => x.id !== m.id))}>
                Remover este remédio
              </button>
            </article>
          ))}

          <button type="button" className="botao" onClick={() => setMeds((l) => [...l, novoRemedio(l.length)])}>
            + Adicionar remédio que faltou
          </button>
        </div>
      </div>

      <div className="confirmacao">
        <fieldset className="quem-conferiu">
          <legend>Quem conferiu com a receita?</legend>
          <div className="opcoes-conferiu">
            {Object.entries(QUEM_CONFERIU).map(([id, rotulo]) => (
              <label key={id} className="opcao">
                <input type="radio" name="quem" value={id} checked={quem === id} onChange={() => setQuem(id)} />
                {rotulo.charAt(0).toUpperCase() + rotulo.slice(1)}
              </label>
            ))}
            <label className="opcao">
              <input type="radio" name="quem" value="ninguem" checked={quem === 'ninguem'} onChange={() => setQuem('ninguem')} />
              Ainda não tem quem confira
            </label>
          </div>
          {quem === 'ninguem' && (
            <p className="pequeno">
              Tudo bem: o cartão sai com o aviso "ainda não conferido" e um QR code para o farmacêutico conferir
              quando você for buscar o remédio.
            </p>
          )}
        </fieldset>
        <div className="acoes">
          <button className="botao" onClick={onVoltar}>Voltar</button>
          <button
            className="botao botao-primario"
            disabled={!quem || nenhum || !valido}
            onClick={() => onConfirmar(
              meds.map((m) => ({ ...m, horarios: [...m.horarios].sort((a, b) => ordemDoDia(a) - ordemDoDia(b)) })),
              quem === 'ninguem' ? null : quem,
            )}
          >
            Continuar
          </button>
        </div>
        {!valido && <p className="pequeno">Cada remédio precisa de um nome e de pelo menos um horário.</p>}
      </div>
    </section>
  )
}
