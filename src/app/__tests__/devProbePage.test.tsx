import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import ProbePage from '../dev/probe/page'
import { LocaleProvider } from '@/lib/i18n/LocaleProvider'
import { localeStore } from '@/lib/i18n/localeStore'

beforeEach(() => {
  window.localStorage.clear()
  localeStore.reset()
  localeStore.set('ko')
})

describe('/dev/probe', () => {
  it('renders the pencil probe away from the session screens (decision 016)', () => {
    render(
      <LocaleProvider>
        <ProbePage />
      </LocaleProvider>,
    )

    expect(screen.getByRole('heading', { name: '펜슬 입력 확인' })).toBeInTheDocument()
    expect(screen.getByText('아직 입력이 없어요')).toBeInTheDocument()
  })
})
