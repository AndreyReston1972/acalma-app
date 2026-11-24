/*
 * Cartões para quem cuida junto (24/11/2026).
 *
 * A pessoa transforma uma frase (ou um conjunto de frases) em imagem 1080x1350 e manda
 * pelo próprio celular para avó, pai, babá ou escola. Tudo é desenhado no aparelho:
 * nenhuma imagem, frase ou nome sai daqui a não ser pelo compartilhamento que a pessoa faz.
 *
 * O nome da criança é opcional, fica só na memória enquanto o app está aberto
 * (não vai para o localStorage, para a sincronização nem para o servidor) e aparece
 * apenas na imagem.
 */

export const LARGURA = 1080
export const ALTURA = 1350
export const NOME_MAX = 20

const LINK_BASE = 'https://nexo-edu.com/acalma.html?utm_source=cartao&utm_campaign='
export const LINK_FRASE = LINK_BASE + 'acalma-cartao'
export const LINK_FAMILIA = LINK_BASE + 'acalma-familia'
const RODAPE_LINK = 'nexo-edu.com/acalma.html'

const COR = {
  creme: '#FDF8F3',
  verde: '#3B6857',
  verdeProfundo: '#2F5446',
  coralTexto: '#B4441A',
  texto2: '#5A6A5D',
  linha: '#E4D8C6',
  ouro: '#F0C58F',
  cremeSuave: '#E8E2D6',
}
const DISPLAY = '"Playfair Display", Georgia, serif'
const SANS = '"DM Sans", system-ui, sans-serif'

/* ---------- nome (só em memória) ---------- */

let nomeEmMemoria = ''
export const lerNome = () => nomeEmMemoria
export function gravarNome(nome: string) {
  nomeEmMemoria = nome.slice(0, NOME_MAX)
}

/** Nome pronto para a imagem: sem espaços sobrando, só letras, espaço, hífen e apóstrofo. */
export function normalizarNome(nome: string): string {
  const limpo = nome.replace(/\s+/g, ' ').trim().slice(0, NOME_MAX).trim()
  return /^[\p{L}][\p{L} '’-]*$/u.test(limpo) ? limpo : ''
}

/** "Você queria muito." + "Pedro" -> "Pedro, você queria muito." */
export function personalizar(frase: string, nome: string): string {
  const n = normalizarNome(nome)
  if (!n) return frase
  return `${n}, ${frase.charAt(0).toLowerCase()}${frase.slice(1)}`
}

export const entreAspas = (frase: string) => `“${frase}”`

/* ---------- texto ---------- */

/** Quebra em linhas que cabem na largura. Palavra maior que a linha fica sozinha. */
export function quebrarLinhas(texto: string, largura: number, medir: (t: string) => number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of texto.split(/\s+/).filter(Boolean)) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra
    if (atual && medir(tentativa) > largura) {
      linhas.push(atual)
      atual = palavra
    } else atual = tentativa
  }
  if (atual) linhas.push(atual)
  return linhas
}

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string }

function espacamento(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
}

/** Maior fonte (de max até min) em que o texto cabe na altura; devolve linhas e tamanho. */
function ajustar(ctx: Ctx, texto: string, fonte: (t: number) => string, largura: number, alturaMax: number, max: number, min: number, entrelinha: number) {
  for (let t = max; t >= min; t -= 2) {
    ctx.font = fonte(t)
    const linhas = quebrarLinhas(texto, largura, (s) => ctx.measureText(s).width)
    if (linhas.length * t * entrelinha <= alturaMax) return { linhas, tamanho: t }
  }
  ctx.font = fonte(min)
  return { linhas: quebrarLinhas(texto, largura, (s) => ctx.measureText(s).width), tamanho: min }
}

async function fontesProntas() {
  const f = (document as Document & { fonts?: FontFaceSet }).fonts
  if (!f) return
  await Promise.all(
    [`600 60px ${DISPLAY}`, `500 44px ${DISPLAY}`, `500 28px ${SANS}`, `600 28px ${SANS}`].map((d) => f.load(d).catch(() => [])),
  )
}

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => ok(null)
    img.src = src
  })
}

function pilula(ctx: Ctx, x: number, y: number, texto: string) {
  ctx.font = `600 26px ${SANS}`
  espacamento(ctx, 3)
  const w = ctx.measureText(texto).width + 48
  const h = 58
  ctx.fillStyle = 'rgba(47, 84, 70, 0.92)'
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, h / 2)
  ctx.fill()
  ctx.fillStyle = COR.ouro
  ctx.textBaseline = 'middle'
  ctx.fillText(texto, x + 24, y + h / 2 + 1)
  espacamento(ctx, 0)
}

function rodape(ctx: Ctx, escuro: boolean) {
  const y = 1232
  ctx.fillStyle = escuro ? 'rgba(255,255,255,0.16)' : COR.linha
  ctx.fillRect(72, y, LARGURA - 144, 2)
  ctx.textBaseline = 'middle'
  ctx.font = `600 32px ${DISPLAY}`
  ctx.fillStyle = escuro ? COR.ouro : COR.verde
  ctx.textAlign = 'left'
  ctx.fillText('Acalma', 72, y + 60)
  ctx.font = `500 26px ${SANS}`
  ctx.fillStyle = escuro ? COR.cremeSuave : COR.texto2
  ctx.textAlign = 'right'
  ctx.fillText(`Frases para a hora da birra: ${RODAPE_LINK}`, LARGURA - 72, y + 60)
  ctx.textAlign = 'left'
}

function contexto(canvas: HTMLCanvasElement): Ctx | null {
  canvas.width = LARGURA
  canvas.height = ALTURA
  try {
    return canvas.getContext('2d') as Ctx | null
  } catch {
    return null
  }
}

/* ---------- cartão de uma frase ---------- */

export interface DadosFrase {
  foto: string
  titulo: string
  frase: string
  nome: string
}

export async function desenharCartaoFrase(canvas: HTMLCanvasElement, d: DadosFrase): Promise<boolean> {
  const ctx = contexto(canvas)
  if (!ctx) return false
  const [, foto] = await Promise.all([fontesProntas(), carregarImagem(d.foto)])

  ctx.fillStyle = COR.creme
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  const alturaFoto = 760
  if (foto) ctx.drawImage(foto, 0, 0, LARGURA, alturaFoto)
  const g = ctx.createLinearGradient(0, alturaFoto - 170, 0, alturaFoto)
  g.addColorStop(0, 'rgba(253,248,243,0)')
  g.addColorStop(1, COR.creme)
  ctx.fillStyle = g
  ctx.fillRect(0, alturaFoto - 170, LARGURA, 172)
  pilula(ctx, 56, 44, d.titulo.toUpperCase())

  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 28px ${SANS}`
  espacamento(ctx, 4)
  ctx.fillStyle = COR.coralTexto
  ctx.fillText('NA HORA DA BIRRA, TENTE DIZER', 72, 808)
  espacamento(ctx, 0)

  const texto = entreAspas(personalizar(d.frase, d.nome))
  const { linhas, tamanho } = ajustar(ctx, texto, (t) => `600 ${t}px ${DISPLAY}`, LARGURA - 144, 1200 - 840, 70, 44, 1.16)
  ctx.fillStyle = COR.verdeProfundo
  linhas.forEach((l, i) => ctx.fillText(l, 72, 840 + tamanho * 0.95 + i * tamanho * 1.16))

  rodape(ctx, false)
  return true
}

/* ---------- combinado da família ---------- */

export interface ItemFamilia {
  titulo: string
  frase: string
}

export const tituloFamilia = (nome: string) => {
  const n = normalizarNome(nome)
  return n ? `Com ${n}, a gente fala assim` : 'Em casa, a gente fala assim'
}

export async function desenharCartaoFamilia(canvas: HTMLCanvasElement, nome: string, itens: ItemFamilia[]): Promise<boolean> {
  const ctx = contexto(canvas)
  if (!ctx) return false
  await fontesProntas()

  ctx.fillStyle = COR.verdeProfundo
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  const x = 80
  const largura = LARGURA - 2 * x

  ctx.textBaseline = 'alphabetic'
  ctx.font = `600 28px ${SANS}`
  espacamento(ctx, 4)
  ctx.fillStyle = COR.ouro
  ctx.fillText('COMBINADO DA FAMÍLIA', x, 132)
  espacamento(ctx, 0)

  const titulo = ajustar(ctx, tituloFamilia(nome), (t) => `600 ${t}px ${DISPLAY}`, largura, 190, 76, 56, 1.1)
  ctx.fillStyle = COR.creme
  let y = 160
  titulo.linhas.forEach((l) => {
    y += titulo.tamanho * 1.1
    ctx.fillText(l, x, y - titulo.tamanho * 0.15)
  })

  const topo = y + 56
  const limite = 1190
  // Fonte das frases: a maior (56 a 32) em que todos os itens cabem.
  let tamanho = 56
  let blocos: string[][] = []
  for (; tamanho >= 32; tamanho -= 2) {
    ctx.font = `500 ${tamanho}px ${DISPLAY}`
    blocos = itens.map((it) => quebrarLinhas(entreAspas(it.frase), largura, (s) => ctx.measureText(s).width))
    const total = blocos.reduce((soma, b) => soma + 40 + b.length * tamanho * 1.22, 0) + (itens.length - 1) * 34
    if (topo + total <= limite) break
  }
  tamanho = Math.max(tamanho, 32)
  y = topo
  itens.forEach((it, i) => {
    ctx.font = `600 24px ${SANS}`
    espacamento(ctx, 3)
    ctx.fillStyle = COR.ouro
    ctx.fillText(it.titulo.toUpperCase(), x, y + 24)
    espacamento(ctx, 0)
    y += 40
    ctx.font = `500 ${tamanho}px ${DISPLAY}`
    ctx.fillStyle = COR.creme
    for (const l of blocos[i]) {
      y += tamanho * 1.22
      ctx.fillText(l, x, y - tamanho * 0.22)
    }
    y += 34
  })

  rodape(ctx, true)
  return true
}

/* ---------- envio ---------- */

export const textoFrase = () =>
  `Combinei esta frase para a hora da birra. Vamos falar do mesmo jeito? 💛\nFeito com o Acalma: ${LINK_FRASE}`
export const textoFamilia = () =>
  `Estas são as frases que a gente vai usar na hora da birra. Vamos falar todos do mesmo jeito? 💛\nFeito com o Acalma: ${LINK_FAMILIA}`

export function paraBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((ok) => {
    try {
      canvas.toBlob((b) => ok(b), 'image/jpeg', 0.9)
    } catch {
      ok(null)
    }
  })
}

export function baixar(blob: Blob, arquivo: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = arquivo
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export const linkWhatsApp = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`

export type ResultadoEnvio = 'enviado' | 'cancelado' | 'sem-suporte'

/** Compartilha a imagem e o texto pelo celular. Sem suporte a arquivos, devolve 'sem-suporte'. */
export async function compartilharImagem(blob: Blob, arquivo: string, texto: string): Promise<ResultadoEnvio> {
  const arq = new File([blob], arquivo, { type: 'image/jpeg' })
  if (!navigator.canShare?.({ files: [arq] })) return 'sem-suporte'
  try {
    await navigator.share({ files: [arq], text: texto })
    return 'enviado'
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError' ? 'cancelado' : 'sem-suporte'
  }
}
