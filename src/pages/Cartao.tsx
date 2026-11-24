import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { BarraTopo } from '../components/BarraTopo'
import { botaoTexto, margem } from '../components/ui'
import { buscarCaminho, buscarSituacao } from '../content/situacoes'
import { CampoNome, EnvioCartao } from '../cartao/EnvioCartao'
import { desenharCartaoFrase, gravarNome, lerNome, normalizarNome, textoFrase } from '../cartao/cartao'

/* Cartão de uma frase (a da orientação ou a de um caminho), para mandar a quem cuida junto. */
export function Cartao() {
  const { situacaoId, caminhoId } = useParams()
  const situacao = buscarSituacao(situacaoId)
  const caminho = buscarCaminho(situacao, caminhoId)
  const [nome, setNome] = useState(lerNome)

  if (!situacao) return <Navigate to="/agora" replace />
  if (caminhoId && !caminho) return <Navigate to={`/cartao/${situacao.id}`} replace />

  const frase = caminho ? caminho.frase : situacao.frase
  const voltar = `/agora/${situacao.id}${caminho ? `/${caminho.id}` : ''}`
  const nomeOk = normalizarNome(nome)

  return (
    <div className="entrada flex min-h-dvh flex-col">
      <BarraTopo voltarPara={voltar} rotuloVoltar="Voltar à orientação" fecharPara="/" />
      <main className={`${margem} flex-1 pb-[calc(env(safe-area-inset-bottom)+2rem)]`}>
        <h1 className="font-display text-[1.625rem] font-semibold leading-[1.15] tracking-[-0.01em] text-verde-profundo">
          Mande esta frase para quem cuida junto
        </h1>
        <p className="mt-2 text-[1rem] leading-relaxed text-texto-2">
          Avó, pai, babá, escola: quando todos usam as mesmas palavras, fica mais fácil para a criança saber o que esperar.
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

        <div className="mt-5">
          <EnvioCartao
            chave={`${situacao.id}|${caminho?.id ?? ''}|${nomeOk}`}
            desenhar={(c) => desenharCartaoFrase(c, { foto: `/cartoes/${situacao.id}.jpg`, titulo: situacao.titulo, frase, nome: nomeOk })}
            arquivo={`acalma-${situacao.id}.jpg`}
            texto={textoFrase()}
          />
        </div>

        <Link to="/familia" className={`${botaoTexto} mt-4 w-full`}>
          Juntar várias frases no combinado da família
        </Link>
      </main>
    </div>
  )
}
