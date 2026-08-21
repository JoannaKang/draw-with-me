'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'

import { useLocale } from '@/lib/i18n/LocaleProvider'

/**
 * 보호자의 「고르는 판」 — S5에서만 서는 코너 열쇠 (scratch-loop §7.4 · §8.2).
 *
 * 아이 영역에는 고르는 판으로 가는 문이 **없다 — 의도적으로**(§8.2): 문이 있으면 매
 * 바퀴 고르게 되어 인사이트 6("고르는 화면으로 돌아가지 말라")에 정면으로 역행한다.
 * "공룡 말고 고양이"는 2세가 화면 조작으로 표현하는 일이 아니라 말로 하는 일이고,
 * 말을 받는 것은 보호자다 (결정 029의 전제 그대로).
 *
 * **S5에서만 렌더된다**: S2·SF에서 누르면 아이가 칠하던 종이가 눈앞에서 사라진다
 * (PRD 2장 전환/종료 시 정서 반응). S5는 이미 한 바퀴가 끝난 자리라 잃는 것이 없다.
 *
 * 홀드가 아니라 탭이다 — 결정 011·019의 게이트 사유 셋(세션을 끊는다 / 되돌릴 수 없다 /
 * 정밀 조작 표면을 띄운다) 어디에도 해당하지 않는다. 「모두 보기」가 탭인 것과 같다.
 *
 * **자리가 스트립이라 두 조각으로 나뉘어 있다.** 보호자 코너는 L1 안(`TimerBar`의
 * `corner`)이고 놀이 화면은 그 아래 상자 안이라, 한 쪽이 다른 쪽의 자손이 아니다.
 * 그래서 페이지가 코너에 자리 하나(`usePickBoardCorner`)를 내어 주고, 놀이 화면이
 * 자기가 S5일 때만 그 자리에 열쇠를 건다(`usePickBoardKey`). 걸려 있지 않으면 코너는
 * 비어 있다 — 스트립이 자기 위에 무엇이 서는지 알 필요가 없다.
 */

/** 코너에 열쇠를 걸었다 놓는 자리. 없으면(= 코너를 내어 준 페이지가 아니면) 조용하다. */
export type PickBoardSlot = (open: (() => void) | null) => void

const SlotContext = createContext<PickBoardSlot | null>(null)

export const PickBoardProvider = SlotContext

/**
 * 코너 쪽 — 걸린 열쇠가 있으면 문 하나를 내어 준다.
 *
 * `door`를 보호자 스트립의 코너에 그대로 놓으면 된다 (page.tsx).
 */
export function usePickBoardCorner(): { door: ReactNode; slot: PickBoardSlot } {
  const [open, setOpen] = useState<(() => void) | null>(null)

  /* 상태에 함수를 담는다 — 갱신 함수로 오해되지 않게 한 겹 감싼다. */
  const slot = useCallback<PickBoardSlot>((next) => setOpen(() => next), [])

  return {
    door: open === null ? null : <PickBoardButton onTap={open} />,
    slot,
  }
}

/** 화면 쪽 — 열쇠를 걸어 두는 동안만 코너에 문이 선다. `open`은 안정된 함수여야 한다. */
export function usePickBoardKey(open: (() => void) | null) {
  const slot = useContext(SlotContext)

  useEffect(() => {
    if (slot === null || open === null) return

    slot(open)
    return () => slot(null)
  }, [slot, open])
}

/** 포인터가 이미 처리한 조작인가 — 키보드의 click만 남긴다 (`PaperDoor`와 같은 처리). */
const fromKeyboard = (event: ReactMouseEvent<HTMLButtonElement>) => event.detail === 0

/**
 * 보호자 타깃 하나 (§7.4 규격 — 아이 타깃의 1/4 이하, 언어 토글과 같은 크기).
 *
 * 활성화는 `pointerdown`이다 (§3.1 단서 — 보호자도 펜으로 누른다). 색은 놓인 자리에서
 * 물려받는다: 코너는 딥그린 스트립 위이고, 언어 토글이 이미 그 규칙을 쓴다.
 */
function PickBoardButton({ onTap }: { onTap: () => void }) {
  const { t } = useLocale()

  return (
    <button
      type="button"
      data-testid="pick-board"
      onPointerDown={onTap}
      onClick={(event) => {
        if (fromKeyboard(event)) onTap()
      }}
      className="stamp-button bg-card px-4 py-1.5 text-sm text-ink-soft"
    >
      {t('guardian.pickBoard')}
    </button>
  )
}
