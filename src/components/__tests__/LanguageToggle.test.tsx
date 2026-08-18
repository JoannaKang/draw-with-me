import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { LanguageToggle } from '../LanguageToggle'
import { LocaleProvider, useLocale } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'

function Title() {
  const { t } = useLocale()
  return <h1>{t('app.title')}</h1>
}

function renderToggle() {
  return render(
    <LocaleProvider>
      <Title />
      <LanguageToggle />
    </LocaleProvider>,
  )
}

describe('LanguageToggle', () => {
  beforeEach(() => {
    window.localStorage.clear()
    localeStore.reset()
  })

  it('switches the surrounding copy between ko and en-GB', async () => {
    const user = userEvent.setup()
    renderToggle()

    await user.click(screen.getByRole('button', { name: '한국어' }))
    expect(screen.getByRole('heading')).toHaveTextContent('그려봐')

    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading')).toHaveTextContent('Draw With Me')
  })

  it('marks the active language as pressed', async () => {
    const user = userEvent.setup()
    renderToggle()

    await user.click(screen.getByRole('button', { name: '한국어' }))
    expect(screen.getByRole('button', { name: '한국어' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('remembers the choice across remounts', async () => {
    const user = userEvent.setup()
    const { unmount } = renderToggle()
    await user.click(screen.getByRole('button', { name: 'English' }))
    unmount()

    renderToggle()
    expect(await screen.findByRole('heading')).toHaveTextContent('Draw With Me')
  })
})
