import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ProvedorAviso } from '../components/Aviso'
import { Rotas } from '../App'
import { situacoes } from '../content/situacoes'
import { fotoDaSituacao } from '../content/cenas'
import {
  LINK_FAMILIA,
  LINK_FRASE,
  lerNome,
  normalizarNome,
  personalizar,
  quebrarLinhas,
  textoFamilia,
  textoFrase,
  tituloFamilia,
} from '../cartao/cartao'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

function abrir(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <ProvedorAviso>
        <Rotas />
      </ProvedorAviso>
    </MemoryRouter>,
  )
}

describe('cartão: nome e texto', () => {
  it('o nome é opcional, limpo e sem símbolos', () => {
    expect(normalizarNome('  Pedro   Henrique ')).toBe('Pedro Henrique')
    expect(normalizarNome('Ana-Luísa')).toBe('Ana-Luísa')
    expect(normalizarNome('')).toBe('')
    expect(normalizarNome('<script>')).toBe('')
    expect(normalizarNome('123')).toBe('')
    expect(normalizarNome('Maximiliano Alexandre de Souza').length).toBeLessThanOrEqual(20)
  })

  it('personaliza a frase só quando há nome', () => {
    expect(personalizar('Você queria muito. Hoje não.', 'Pedro')).toBe('Pedro, você queria muito. Hoje não.')
    expect(personalizar('Está difícil agora. Eu estou aqui.', '')).toBe('Está difícil agora. Eu estou aqui.')
    expect(tituloFamilia('Bia')).toBe('Com Bia, a gente fala assim')
    expect(tituloFamilia('')).toBe('Em casa, a gente fala assim')
  })

  it('quebra o texto pela largura, sem perder palavras', () => {
    const medir = (t: string) => t.length * 10
    const linhas = quebrarLinhas('Você queria muito. Hoje não. Eu fico aqui com você.', 200, medir)
    expect(linhas.every((l) => medir(l) <= 200)).toBe(true)
    expect(linhas.join(' ')).toBe('Você queria muito. Hoje não. Eu fico aqui com você.')
  })

  it('o texto do envio leva ao Acalma com origem marcada e não leva o nome', () => {
    expect(textoFrase()).toContain(LINK_FRASE)
    expect(textoFamilia()).toContain(LINK_FAMILIA)
    expect(LINK_FRASE).toMatch(/utm_source=cartao&utm_campaign=acalma-cartao$/)
    expect(LINK_FAMILIA).toMatch(/utm_campaign=acalma-familia$/)
  })

  it('toda situação tem cena e foto do cartão publicadas', () => {
    for (const s of situacoes) {
      expect(existsSync(join('public', fotoDaSituacao[s.id])), s.id).toBe(true)
      expect(existsSync(join('public', 'cartoes', `${s.id}.jpg`)), s.id).toBe(true)
    }
  })
})

describe('cartão: telas', () => {
  it('da orientação chega ao cartão da frase, com o nome só em memória', async () => {
    const u = userEvent.setup()
    abrir('/agora/birra-mercado')
    await u.click(screen.getByRole('link', { name: /mandar esta frase para quem cuida junto/i }))
    expect(screen.getByRole('heading', { level: 1, name: /mande esta frase/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /prévia do cartão/i })).toBeInTheDocument()
    await u.type(screen.getByLabelText(/nome da criança/i), 'Pedro')
    expect(lerNome()).toBe('Pedro')
    expect(JSON.stringify({ ...localStorage })).not.toContain('Pedro')
  })

  it('o cartão de um caminho usa a frase do caminho e caminho inválido volta ao cartão da situação', () => {
    abrir('/cartao/depois-do-grito/xyz')
    expect(screen.getByRole('heading', { level: 1, name: /mande esta frase/i })).toBeInTheDocument()
  })

  it('combinado da família: começa com 3 frases e aceita no máximo 4', async () => {
    const u = userEvent.setup()
    abrir('/')
    await u.click(screen.getByRole('link', { name: /combinado da família/i }))
    const grupo = screen.getByRole('group', { name: /frases/i })
    expect(within(grupo).getAllByRole('checkbox', { checked: true })).toHaveLength(3)
    await u.click(within(grupo).getByRole('checkbox', { name: /depois que eu gritei/i }))
    expect(within(grupo).getAllByRole('checkbox', { checked: true })).toHaveLength(4)
    expect(within(grupo).getByRole('checkbox', { name: /choro que não passa/i })).toBeDisabled()
    expect(screen.getByText(/para trocar, desmarque/i)).toBeInTheDocument()
  })
})
