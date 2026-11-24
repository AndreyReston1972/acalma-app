import { useEffect, useRef, useState } from 'react'
import { useAviso } from '../components/Aviso'
import { botaoPrimario, botaoSecundario } from '../components/ui'
import { baixar, compartilharImagem, linkWhatsApp, NOME_MAX, paraBlob } from './cartao'

/*
 * Prévia do cartão + envio. A imagem é redesenhada a cada mudança (nome, frases escolhidas)
 * e enviada pelo compartilhamento do próprio celular. Sem suporte a arquivos (computador,
 * alguns navegadores), a imagem é salva e o WhatsApp abre com o texto e o link.
 */
export function EnvioCartao({
  desenhar,
  chave,
  arquivo,
  texto,
  desativado = false,
}: {
  desenhar: (c: HTMLCanvasElement) => Promise<boolean>
  /** Muda quando o conteúdo do cartão muda (redesenha). */
  chave: string
  arquivo: string
  texto: string
  desativado?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [pronto, setPronto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [semSuporte, setSemSuporte] = useState(false)
  const avisar = useAviso()

  useEffect(() => {
    let vivo = true
    const c = ref.current
    if (!c) return
    desenhar(c).then((ok) => vivo && setPronto(ok))
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  async function enviar() {
    const c = ref.current
    if (!c || ocupado) return
    setOcupado(true)
    try {
      const blob = await paraBlob(c)
      if (!blob) return avisar('Não foi possível montar a imagem agora.')
      const r = await compartilharImagem(blob, arquivo, texto)
      if (r === 'sem-suporte') {
        baixar(blob, arquivo)
        setSemSuporte(true)
        avisar('Imagem salva. Agora envie pelo WhatsApp.')
      }
    } finally {
      setOcupado(false)
    }
  }

  async function salvar() {
    const c = ref.current
    if (!c) return
    const blob = await paraBlob(c)
    if (!blob) return avisar('Não foi possível montar a imagem agora.')
    baixar(blob, arquivo)
    avisar('Imagem salva')
  }

  return (
    <div>
      <canvas
        ref={ref}
        role="img"
        aria-label="Prévia do cartão"
        className="block aspect-[4/5] h-auto w-full rounded-[var(--radius-cartao)] bg-bege shadow-[var(--shadow-suave)]"
      />
      <div className="mt-4 flex flex-col gap-2">
        <button type="button" className={botaoPrimario} onClick={enviar} disabled={desativado || !pronto || ocupado}>
          Mandar para quem cuida junto
        </button>
        <button type="button" className={botaoSecundario} onClick={salvar} disabled={desativado || !pronto}>
          Salvar imagem
        </button>
        {semSuporte && (
          <a href={linkWhatsApp(texto)} target="_blank" rel="noopener noreferrer" className={botaoSecundario}>
            Abrir o WhatsApp com o texto
          </a>
        )}
      </div>
    </div>
  )
}

/** Campo do nome da criança: opcional, só na memória. */
export function CampoNome({ valor, mudar }: { valor: string; mudar: (v: string) => void }) {
  return (
    <div>
      <label htmlFor="nome-crianca" className="rotulo">Nome da criança (opcional)</label>
      <input
        id="nome-crianca"
        type="text"
        autoComplete="off"
        autoCapitalize="words"
        maxLength={NOME_MAX}
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        placeholder="Ex.: Pedro"
        className="mt-1.5 block min-h-14 w-full rounded-[var(--radius-controle)] border border-linha bg-white px-4 text-[1.0625rem] text-texto"
      />
      <p className="mt-1.5 text-[0.875rem] text-texto-2">Aparece só no cartão. O nome não é guardado.</p>
    </div>
  )
}
