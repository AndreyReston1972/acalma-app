import { useState } from 'react'
import { BarraTopo } from '../components/BarraTopo'
import { margem } from '../components/ui'
import { IconeCheck } from '../ilustracoes/icones'
import { situacoes } from '../content/situacoes'
import type { SituacaoId } from '../content/tipos'
import { CampoNome, EnvioCartao } from '../cartao/EnvioCartao'
import { desenharCartaoFamilia, gravarNome, lerNome, normalizarNome, textoFamilia } from '../cartao/cartao'

export const FAMILIA_MAX = 4
/* Escolha só na memória, como o nome: volta ao padrão quando o app é fechado. */
const memoria: { escolha: SituacaoId[] } = { escolha: ['desligar-tela', 'birra-mercado', 'ir-embora'] }
const lembrar = (e: SituacaoId[]) => {
  memoria.escolha = e
}

/*
 * Combinado da família: a pessoa escolhe até 4 frases e manda um cartão só
 * para todos que cuidam da criança.
 */
export function Familia() {
  const [nome, setNome] = useState(lerNome)
  const [escolha, setEscolha] = useState<SituacaoId[]>(() => memoria.escolha)
  const nomeOk = normalizarNome(nome)
  const itens = situacoes.filter((s) => escolha.includes(s.id)).map((s) => ({ titulo: s.titulo, frase: s.frase }))
  const cheio = escolha.length >= FAMILIA_MAX

  function alternar(id: SituacaoId) {
    const nova = escolha.includes(id) ? escolha.filter((x) => x !== id) : cheio ? escolha : [...escolha, id]
    lembrar(nova)
    setEscolha(nova)
  }

  return (
    <div className="entrada flex min-h-dvh flex-col">
      <BarraTopo voltarPara="/" rotuloVoltar="Voltar ao início" />
      <main className={`${margem} flex-1 pb-[calc(env(safe-area-inset-bottom)+2rem)]`}>
        <h1 className="font-display text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.01em] text-verde-profundo">
          Combinado da família
        </h1>
        <p className="mt-2 text-[1rem] leading-relaxed text-texto-2">
          Escolha até {FAMILIA_MAX} frases que todos vão usar e mande um cartão só para avó, pai, babá ou escola.
        </p>

        <div className="mt-5">
          <CampoNome
            valor={nome}
            mudar={(v) => {
              setNome(v)
              gravarNome(v)
            }}
          />
        </div>

        <fieldset className="mt-6">
          <legend className="rotulo">
            Frases ({escolha.length} de {FAMILIA_MAX})
          </legend>
          <ul className="mt-2 divide-y divide-linha border-y border-linha">
            {situacoes.map((s) => {
              const marcada = escolha.includes(s.id)
              const bloqueada = !marcada && cheio
              return (
                <li key={s.id}>
                  <label
                    className={`tocavel -mx-2 flex min-h-16 cursor-pointer items-start gap-3 rounded-[var(--radius-controle)] px-2 py-3 hover:bg-bege ${bloqueada ? 'opacity-50' : ''}`}
                  >
                    <input type="checkbox" className="peer sr-only" checked={marcada} disabled={bloqueada} onChange={() => alternar(s.id)} />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border-2 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-coral ${marcada ? 'border-verde bg-verde text-white' : 'border-linha bg-white text-transparent'}`}
                    >
                      <IconeCheck />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-tight text-texto">{s.titulo}</span>
                      <span className="mt-0.5 block text-[0.9375rem] italic leading-snug text-texto-2">“{s.frase}”</span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
          {cheio && <p className="mt-2 text-[0.875rem] text-texto-2">Para trocar, desmarque uma frase.</p>}
        </fieldset>

        <div className="mt-6">
          <EnvioCartao
            chave={`${escolha.join(',')}|${nomeOk}`}
            desenhar={(c) => desenharCartaoFamilia(c, nomeOk, itens)}
            arquivo="acalma-combinado-da-familia.jpg"
            texto={textoFamilia()}
            desativado={itens.length === 0}
          />
        </div>
      </main>
    </div>
  )
}
